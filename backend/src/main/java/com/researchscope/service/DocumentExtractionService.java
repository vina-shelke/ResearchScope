package com.researchscope.service;

import com.researchscope.dto.AuthorDTO;
import com.researchscope.dto.PaperDTO;
import com.researchscope.dto.SourceEvidenceDTO;
import com.researchscope.entity.PaperChunk;
import com.researchscope.repository.PaperChunkRepository;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.URI;
import java.net.URL;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class DocumentExtractionService {

    private static final Logger log = LoggerFactory.getLogger(DocumentExtractionService.class);

    @Value("${researchscope.pdf.max-pages:20}")
    private int maxPages = 20;

    @Value("${researchscope.pdf.max-bytes:15728640}")
    private int maxBytes = 15 * 1024 * 1024; // 15 MB

    private final PaperChunkRepository paperChunkRepository;
    private final EmbeddingService embeddingService;

    // Hot in-JVM L1 cache backed by persistent paper_chunks table in MySQL
    private final Map<String, List<DocumentChunk>> chunkCache = Collections.synchronizedMap(new LinkedHashMap<>() {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, List<DocumentChunk>> eldest) {
            return size() > 150;
        }
    });

    @Autowired
    public DocumentExtractionService(
            PaperChunkRepository paperChunkRepository,
            EmbeddingService embeddingService
    ) {
        this.paperChunkRepository = paperChunkRepository;
        this.embeddingService = embeddingService;
    }

    // No-arg constructor preserved for isolated unit tests
    public DocumentExtractionService() {
        this.paperChunkRepository = null;
        this.embeddingService = new EmbeddingService();
    }

    public static class DocumentChunk {
        private final String section;
        private final String text;
        private final double[] embedding;

        public DocumentChunk(String section, String text) {
            this(section, text, null);
        }

        public DocumentChunk(String section, String text, double[] embedding) {
            this.section = section;
            this.text = text;
            this.embedding = embedding;
        }

        public String getSection() { return section; }
        public String getText() { return text; }
        public double[] getEmbedding() { return embedding; }
    }

    /**
     * Extracts text chunks from persisted DB chunks if available, else PDF full-text (SSRF-guarded),
     * else structured abstract segmentation, and persists chunks + vector embeddings to MySQL.
     */
    public List<DocumentChunk> extractChunks(PaperDTO paper) {
        if (paper == null) return Collections.emptyList();

        String cacheKey = paper.getId() != null ? paper.getId() : paper.getTitle();
        if (cacheKey != null && chunkCache.containsKey(cacheKey)) {
            return chunkCache.get(cacheKey);
        }

        // 1. Check persisted paper_chunks table in DB
        if (paperChunkRepository != null && paper.getId() != null) {
            try {
                List<PaperChunk> persisted = paperChunkRepository.findByPaperIdOrderByChunkIndexAsc(paper.getId());
                if (persisted != null && !persisted.isEmpty()) {
                    List<DocumentChunk> loaded = persisted.stream()
                            .map(pc -> new DocumentChunk(
                                    pc.getSectionName(),
                                    pc.getContent(),
                                    embeddingService.deserialize(pc.getEmbeddingJson())
                            ))
                            .toList();
                    if (cacheKey != null) chunkCache.put(cacheKey, loaded);
                    return loaded;
                }
            } catch (Exception e) {
                log.debug("Failed loading persisted chunks for {}: {}", paper.getId(), e.getMessage());
            }
        }

        List<DocumentChunk> rawChunks = new ArrayList<>();

        // 2. Try PDF download & extraction if open access PDF is present and passes SSRF validation
        if (Boolean.TRUE.equals(paper.getIsOpenAccess()) && paper.getPdfUrl() != null && !paper.getPdfUrl().isBlank()) {
            try {
                rawChunks = extractFromPdfUrl(paper.getPdfUrl());
            } catch (Exception e) {
                log.debug("PDF extraction skipped/failed for {}: {}", paper.getId(), e.getMessage());
            }
        }

        // 3. Fall back to structured abstract chunking
        if (rawChunks.isEmpty()) {
            rawChunks = extractFromAbstract(paper.getAbstractText());
        }

        // 4. Compute embeddings & persist into paper_chunks
        List<DocumentChunk> embeddedChunks = new ArrayList<>();
        List<PaperChunk> entitiesToSave = new ArrayList<>();
        for (int i = 0; i < rawChunks.size(); i++) {
            DocumentChunk chunk = rawChunks.get(i);
            EmbeddingService.EmbeddingResult emb = embeddingService.embed(chunk.getSection() + " " + chunk.getText());
            embeddedChunks.add(new DocumentChunk(chunk.getSection(), chunk.getText(), emb.vector()));

            if (paperChunkRepository != null && paper.getId() != null) {
                String chunkId = paper.getId() + "_c" + i;
                int tokenCount = chunk.getText().split("\\s+").length;
                entitiesToSave.add(new PaperChunk(
                        chunkId,
                        paper.getId(),
                        i,
                        chunk.getSection(),
                        chunk.getText(),
                        embeddingService.serialize(emb.vector()),
                        emb.model(),
                        tokenCount
                ));
            }
        }

        if (paperChunkRepository != null && !entitiesToSave.isEmpty()) {
            try {
                paperChunkRepository.saveAll(entitiesToSave);
            } catch (Exception e) {
                log.debug("Failed persisting chunks for {}: {}", paper.getId(), e.getMessage());
            }
        }

        if (cacheKey != null) {
            chunkCache.put(cacheKey, embeddedChunks);
        }
        return embeddedChunks;
    }

    /**
     * SSRF guard: Permits only public HTTP/HTTPS URLs pointing to public routable IPs.
     */
    public boolean isSafeRemotePdfUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) return false;
        try {
            URI uri = URI.create(rawUrl.trim());
            String scheme = uri.getScheme();
            if (scheme == null || (!scheme.equalsIgnoreCase("http") && !scheme.equalsIgnoreCase("https"))) {
                return false;
            }
            String host = uri.getHost();
            if (host == null || host.isBlank()) return false;
            String lowerHost = host.toLowerCase();
            if (lowerHost.equals("localhost") || lowerHost.endsWith(".local") || lowerHost.endsWith(".internal")) {
                return false;
            }

            InetAddress[] addresses = InetAddress.getAllByName(host);
            if (addresses.length == 0) return false;
            for (InetAddress addr : addresses) {
                if (addr.isAnyLocalAddress()
                        || addr.isLoopbackAddress()
                        || addr.isLinkLocalAddress()
                        || addr.isSiteLocalAddress()
                        || addr.isMulticastAddress()) {
                    return false;
                }
                byte[] b = addr.getAddress();
                // Block CGNAT 100.64.0.0/10 and 169.254.0.0/16 explicitly
                if (b.length == 4) {
                    int first = b[0] & 0xFF;
                    int second = b[1] & 0xFF;
                    if (first == 100 && second >= 64 && second <= 127) return false;
                    if (first == 169 && second == 254) return false;
                    if (first == 0) return false;
                }
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private List<DocumentChunk> extractFromPdfUrl(String pdfUrl) throws Exception {
        if (!isSafeRemotePdfUrl(pdfUrl)) {
            throw new SecurityException("Blocked unsafe or non-public PDF URL: " + pdfUrl);
        }

        URL url = URI.create(pdfUrl.trim()).toURL();
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(4000);
        connection.setReadTimeout(7000);
        connection.setRequestProperty("User-Agent", "ResearchScope-Academic-Bot/1.0");

        int status = connection.getResponseCode();
        if (status >= 300 && status < 400) {
            String location = connection.getHeaderField("Location");
            if (!isSafeRemotePdfUrl(location)) {
                throw new SecurityException("Blocked unsafe PDF redirect target");
            }
            connection.disconnect();
            connection = (HttpURLConnection) URI.create(location).toURL().openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(4000);
            connection.setReadTimeout(7000);
            connection.setRequestProperty("User-Agent", "ResearchScope-Academic-Bot/1.0");
        }

        String contentType = connection.getContentType();
        if (contentType != null && contentType.toLowerCase().contains("text/html")) {
            throw new IOException("Target URL returned HTML instead of PDF binary");
        }

        byte[] pdfBytes = readBoundedBytes(connection.getInputStream(), maxBytes);
        if (pdfBytes.length < 5 || !(pdfBytes[0] == '%' && pdfBytes[1] == 'P' && pdfBytes[2] == 'D' && pdfBytes[3] == 'F' && pdfBytes[4] == '-')) {
            throw new IOException("Downloaded payload does not start with %PDF- magic bytes");
        }

        try (PDDocument document = Loader.loadPDF(pdfBytes)) {
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setStartPage(1);
            stripper.setEndPage(Math.min(maxPages, document.getNumberOfPages()));
            String fullText = stripper.getText(document);
            return segmentAcademicSections(fullText);
        }
    }

    private byte[] readBoundedBytes(InputStream is, int limit) throws IOException {
        try (is; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            int total = 0;
            int read;
            while ((read = is.read(buf)) != -1) {
                total += read;
                if (total > limit) {
                    throw new IOException("PDF exceeds maximum permitted size (" + limit + " bytes)");
                }
                out.write(buf, 0, read);
            }
            return out.toByteArray();
        }
    }

    private List<DocumentChunk> segmentAcademicSections(String text) {
        List<DocumentChunk> chunks = new ArrayList<>();
        if (text == null || text.isBlank()) return chunks;

        Pattern sectionPattern = Pattern.compile(
                "(?im)^\\s*(?:\\d+\\.?\\s*)?(abstract|introduction|background|methodology|methods|system model|proposed approach|experimental setup|results|findings|discussion|limitations|conclusion|future work)\\b"
        );

        Matcher matcher = sectionPattern.matcher(text);
        int lastIndex = 0;
        String currentSection = "Abstract";

        while (matcher.find()) {
            int matchStart = matcher.start();
            if (matchStart > lastIndex) {
                String passage = text.substring(lastIndex, matchStart).trim();
                if (passage.length() > 60) {
                    chunks.add(new DocumentChunk(currentSection, truncateSnippet(passage, 800)));
                }
            }
            currentSection = capitalize(matcher.group(1));
            lastIndex = matcher.end();
        }

        if (lastIndex < text.length()) {
            String passage = text.substring(lastIndex).trim();
            if (passage.length() > 60) {
                chunks.add(new DocumentChunk(currentSection, truncateSnippet(passage, 800)));
            }
        }

        return chunks;
    }

    private List<DocumentChunk> extractFromAbstract(String abstractText) {
        List<DocumentChunk> chunks = new ArrayList<>();
        if (abstractText == null || abstractText.isBlank() || abstractText.startsWith("Abstract not available")) {
            return chunks;
        }

        String[] sentences = abstractText.split("(?<=[.!?])\\s+");
        for (String s : sentences) {
            String trimmed = s.trim();
            if (trimmed.length() < 30) continue;

            String lower = trimmed.toLowerCase();
            if (lower.contains("aim") || lower.contains("propose") || lower.contains("present") || lower.contains("investigate")) {
                chunks.add(new DocumentChunk("Objectives", trimmed));
            } else if (lower.contains("method") || lower.contains("algorithm") || lower.contains("framework") || lower.contains("model")) {
                chunks.add(new DocumentChunk("Methodology", trimmed));
            } else if (lower.contains("show") || lower.contains("demonstrate") || lower.contains("result") || lower.contains("achieve") || lower.contains("find")) {
                chunks.add(new DocumentChunk("Findings", trimmed));
            } else if (lower.contains("limit") || lower.contains("challenge") || lower.contains("however") || lower.contains("vulnerable") || lower.contains("rely")) {
                chunks.add(new DocumentChunk("Limitations", trimmed));
            } else {
                chunks.add(new DocumentChunk("Abstract Excerpt", trimmed));
            }
        }

        if (chunks.isEmpty()) {
            chunks.add(new DocumentChunk("Abstract", abstractText.trim()));
        }

        return chunks;
    }

    /**
     * Builds vector-ranked verified source evidence items for a paper.
     */
    public List<SourceEvidenceDTO> buildSourceEvidence(PaperDTO paper, String query) {
        List<SourceEvidenceDTO> list = new ArrayList<>();
        if (paper == null) return list;

        List<DocumentChunk> chunks = extractChunks(paper);
        List<String> authorNames = paper.getAuthors() != null
                ? paper.getAuthors().stream().map(AuthorDTO::getName).toList()
                : Collections.emptyList();

        double[] queryVec = (query != null && !query.isBlank()) ? embeddingService.embed(query).vector() : null;

        record ScoredChunk(DocumentChunk chunk, double score) {}
        List<ScoredChunk> scored = new ArrayList<>();
        for (DocumentChunk chunk : chunks) {
            double score = 0.0;
            if (queryVec != null && chunk.getEmbedding() != null && chunk.getEmbedding().length == queryVec.length) {
                score = embeddingService.cosineSimilarity(queryVec, chunk.getEmbedding());
            } else if (query != null && !query.isBlank()) {
                long termHits = Arrays.stream(query.toLowerCase().split("\\s+"))
                        .filter(term -> term.length() > 3 && chunk.getText().toLowerCase().contains(term))
                        .count();
                score = Math.min(1.0, termHits * 0.25);
            }
            scored.add(new ScoredChunk(chunk, score));
        }

        scored.sort(Comparator.comparingDouble(ScoredChunk::score).reversed());

        for (ScoredChunk sc : scored) {
            DocumentChunk chunk = sc.chunk();
            list.add(new SourceEvidenceDTO(
                    paper.getId(),
                    paper.getTitle(),
                    authorNames,
                    paper.getPublicationYear(),
                    paper.getVenue(),
                    paper.getDoi(),
                    paper.getUrl(),
                    paper.getPdfUrl(),
                    chunk.getSection(),
                    chunk.getText(),
                    "DIRECTLY_REPORTED",
                    "VERIFIED_GROUNDED"
            ));
            if (list.size() >= 3) break;
        }

        return list;
    }

    private String truncateSnippet(String text, int maxLength) {
        String clean = text.replaceAll("\\s+", " ").trim();
        if (clean.length() <= maxLength) return clean;
        return clean.substring(0, maxLength) + "...";
    }

    private String capitalize(String str) {
        if (str == null || str.isEmpty()) return str;
        return str.substring(0, 1).toUpperCase() + str.substring(1).toLowerCase();
    }
}
