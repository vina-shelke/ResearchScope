package com.researchscope.service;

import com.researchscope.dto.PaginatedResponse;
import com.researchscope.dto.PaperDTO;
import com.researchscope.dto.PaperRecommendationDTO;
import com.researchscope.entity.Paper;
import com.researchscope.entity.PaperReference;
import com.researchscope.repository.PaperReferenceRepository;
import com.researchscope.repository.PaperRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.stream.Collectors;

@Service
public class SemanticSearchService {

    private final PaperRepository paperRepository;
    private final PaperReferenceRepository paperReferenceRepository;
    private final PaperService paperService;
    private final EmbeddingService embeddingService;
    private final DocumentExtractionService documentExtractionService;

    private static final Map<String, List<String>> CONCEPT_SYNONYMS = Map.of(
            "cybersecurity", List.of("security", "privacy", "vulnerability", "adversarial", "intrusion", "malware", "encryption"),
            "security", List.of("cybersecurity", "privacy", "protection", "vulnerability", "threat", "adversarial"),
            "llm", List.of("large language model", "generative ai", "transformer", "foundation model", "prompt", "gpt"),
            "generative ai", List.of("llm", "large language model", "chatgpt", "diffusion", "generative adversarial"),
            "healthcare", List.of("medical", "clinical", "health", "hospital", "patient", "biomedical"),
            "education", List.of("learning", "student", "curriculum", "pedagogy", "teaching", "academic"),
            "deep learning", List.of("neural network", "transformer", "representation learning", "backpropagation")
    );

    @Autowired
    public SemanticSearchService(
            PaperRepository paperRepository,
            PaperReferenceRepository paperReferenceRepository,
            PaperService paperService,
            EmbeddingService embeddingService,
            DocumentExtractionService documentExtractionService
    ) {
        this.paperRepository = paperRepository;
        this.paperReferenceRepository = paperReferenceRepository;
        this.paperService = paperService;
        this.embeddingService = embeddingService;
        this.documentExtractionService = documentExtractionService;
    }

    public SemanticSearchService(
            PaperRepository paperRepository,
            PaperReferenceRepository paperReferenceRepository,
            PaperService paperService
    ) {
        this(paperRepository, paperReferenceRepository, paperService, new EmbeddingService(), new DocumentExtractionService());
    }

    public PaginatedResponse<PaperDTO> searchPapersSemantic(String query, int page, int size) {
        if (query == null || query.isBlank()) {
            return paperService.searchPapersExtended(null, null, null, null, null, null, null, null, "citationCount", "desc", page, size);
        }

        String trimmed = query.trim();
        Map<String, Paper> candidatePool = new LinkedHashMap<>();

        // 1. Direct / FULLTEXT candidates
        try {
            Page<Paper> ft = paperRepository.fullTextSearch(trimmed, PageRequest.of(0, 35));
            ft.getContent().forEach(p -> candidatePool.putIfAbsent(p.getId(), p));
        } catch (Exception ignored) {}

        Page<Paper> direct = paperRepository.searchPapersExtended(
                trimmed, null, null, null, null, null, null, null, PageRequest.of(0, 35)
        );
        direct.getContent().forEach(p -> candidatePool.putIfAbsent(p.getId(), p));

        // 2. Synonym concept expansion candidates
        for (String syn : expandConceptTerms(trimmed.toLowerCase())) {
            if (candidatePool.size() >= 70) break;
            Page<Paper> synPage = paperRepository.searchPapersExtended(
                    syn, null, null, null, null, null, null, null, PageRequest.of(0, 15)
            );
            synPage.getContent().forEach(p -> candidatePool.putIfAbsent(p.getId(), p));
        }

        // 3. Broad corpus fallback for vector similarity discovery
        if (candidatePool.size() < 40) {
            paperRepository.findTopCitedPapers(PageRequest.of(0, 50))
                    .forEach(p -> candidatePool.putIfAbsent(p.getId(), p));
        }

        List<PaperDTO> dtos = paperService.toPaperDTOs(new ArrayList<>(candidatePool.values()));
        double[] queryVec = embeddingService.embed(trimmed).vector();
        Set<String> queryTerms = extractTitleWords(trimmed);

        List<PaperDTO> ranked = new ArrayList<>();
        for (PaperDTO dto : dtos) {
            double bestCosine = computePaperVectorSimilarity(dto, queryVec);
            Set<String> titleTerms = extractTitleWords(dto.getTitle() + " " + (dto.getAbstractText() != null ? dto.getAbstractText() : ""));
            long overlap = queryTerms.stream().filter(titleTerms::contains).count();
            double lexicalRatio = queryTerms.isEmpty() ? 0.0 : (double) overlap / queryTerms.size();

            double hybridScore = Math.min(0.99, bestCosine * 0.72 + lexicalRatio * 0.28);
            if (hybridScore >= 0.14 || lexicalRatio > 0) {
                dto.setScore(Math.round(hybridScore * 100.0) / 100.0);
                ranked.add(dto);
            }
        }

        ranked.sort((a, b) -> Double.compare(
                b.getScore() != null ? b.getScore() : 0.0,
                a.getScore() != null ? a.getScore() : 0.0
        ));

        int total = ranked.size();
        int safeSize = Math.max(1, size);
        int from = Math.min(page * safeSize, total);
        int to = Math.min(from + safeSize, total);
        List<PaperDTO> slice = ranked.subList(from, to);
        int totalPages = (int) Math.ceil((double) total / safeSize);

        return new PaginatedResponse<>(slice, page, safeSize, total, totalPages, to >= total);
    }

    private double computePaperVectorSimilarity(PaperDTO paper, double[] queryVec) {
        double maxSim = 0.0;
        List<DocumentExtractionService.DocumentChunk> chunks = documentExtractionService.extractChunks(paper);
        for (DocumentExtractionService.DocumentChunk chunk : chunks) {
            if (chunk.getEmbedding() != null && chunk.getEmbedding().length == queryVec.length) {
                maxSim = Math.max(maxSim, embeddingService.cosineSimilarity(queryVec, chunk.getEmbedding()));
            }
        }
        if (maxSim == 0.0) {
            String summary = (paper.getTitle() != null ? paper.getTitle() : "") + " " +
                    (paper.getAbstractText() != null ? paper.getAbstractText() : "");
            double[] docVec = embeddingService.embed(summary).vector();
            maxSim = embeddingService.cosineSimilarity(queryVec, docVec);
        }
        return maxSim;
    }

    public List<PaperRecommendationDTO> getRecommendationsForPaper(String paperId, int maxRecommendations) {
        Optional<Paper> paperOpt = paperRepository.findById(paperId);
        if (paperOpt.isEmpty()) {
            return Collections.emptyList();
        }

        Paper sourcePaper = paperOpt.get();
        PaperDTO sourceDTO = paperService.toPaperDTO(sourcePaper);
        Set<String> sourceTopicNames = sourceDTO.getTopics() != null
                ? sourceDTO.getTopics().stream().map(t -> t.getName().toLowerCase()).collect(Collectors.toSet())
                : Collections.emptySet();

        double[] sourceVec = embeddingService.embed(
                (sourcePaper.getTitle() != null ? sourcePaper.getTitle() : "") + " " +
                (sourcePaper.getAbstractText() != null ? sourcePaper.getAbstractText() : "")
        ).vector();

        List<PaperReference> references = paperReferenceRepository.findByPaperId(paperId);
        Set<String> citedIds = references.stream().map(PaperReference::getReferencedPaperId).collect(Collectors.toSet());

        List<Paper> candidates = paperRepository.findTopCitedPapers(PageRequest.of(0, 40));
        List<PaperRecommendationDTO> recommendations = new ArrayList<>();

        for (Paper candidate : candidates) {
            if (candidate.getId().equals(paperId)) continue;

            PaperDTO candDTO = paperService.toPaperDTO(candidate);
            Set<String> candTopicNames = candDTO.getTopics() != null
                    ? candDTO.getTopics().stream().map(t -> t.getName().toLowerCase()).collect(Collectors.toSet())
                    : Collections.emptySet();

            Set<String> intersection = new HashSet<>(sourceTopicNames);
            intersection.retainAll(candTopicNames);

            Set<String> sWords = extractTitleWords(sourcePaper.getTitle());
            Set<String> cWords = extractTitleWords(candidate.getTitle());
            Set<String> wordOverlap = new HashSet<>(sWords);
            wordOverlap.retainAll(cWords);

            double wordScore = (!sWords.isEmpty() && !cWords.isEmpty())
                    ? (double) wordOverlap.size() / Math.max(1, Math.min(sWords.size(), cWords.size()))
                    : 0.0;

            double vectorSim = computePaperVectorSimilarity(candDTO, sourceVec);
            boolean isCited = citedIds.contains(candidate.getId());
            double jaccard = (!sourceTopicNames.isEmpty() || !candTopicNames.isEmpty())
                    ? (double) intersection.size() / Math.max(1, sourceTopicNames.size() + candTopicNames.size() - intersection.size())
                    : 0.0;

            double score = Math.max(Math.max(jaccard, vectorSim), wordScore * 0.75) * 0.7 + (isCited ? 0.3 : 0.05);

            if (score > 0.15 || isCited || !intersection.isEmpty() || !wordOverlap.isEmpty()) {
                String reason;
                if (isCited) {
                    reason = "Directly cited by or references this publication with " + intersection.size() + " shared research topics.";
                } else if (!intersection.isEmpty()) {
                    List<String> sampleTopics = intersection.stream().limit(3).toList();
                    reason = "Shares core thematic topics (" + String.join(", ", sampleTopics) + ") and semantic embedding similarity.";
                } else if (vectorSim >= 0.25) {
                    reason = "High semantic vector similarity (" + Math.round(vectorSim * 100) + "%) across paper concepts and abstracts.";
                } else if (!wordOverlap.isEmpty()) {
                    reason = "Strong semantic convergence on foundational terms (" + String.join(", ", wordOverlap.stream().limit(3).toList()) + ").";
                } else {
                    reason = "High citation impact and contextual relevance in adjacent academic disciplines.";
                }

                recommendations.add(new PaperRecommendationDTO(
                        candDTO,
                        Math.round(score * 100.0) / 100.0,
                        new ArrayList<>(intersection),
                        isCited,
                        reason
                ));
            }
        }

        if (recommendations.isEmpty() && !candidates.isEmpty()) {
            for (Paper c : candidates) {
                if (!c.getId().equals(paperId)) {
                    recommendations.add(new PaperRecommendationDTO(
                            paperService.toPaperDTO(c),
                            0.10,
                            Collections.emptyList(),
                            false,
                            "High-impact foundational literature in adjacent scholarly fields."
                    ));
                    if (recommendations.size() >= maxRecommendations) break;
                }
            }
        }

        recommendations.sort((a, b) -> Double.compare(b.getSimilarityScore(), a.getSimilarityScore()));
        return recommendations.stream().limit(Math.max(1, maxRecommendations)).toList();
    }

    private List<String> expandConceptTerms(String lowerQuery) {
        List<String> terms = new ArrayList<>();
        for (var entry : CONCEPT_SYNONYMS.entrySet()) {
            if (lowerQuery.contains(entry.getKey())) {
                terms.addAll(entry.getValue());
            }
        }
        return terms;
    }

    private Set<String> extractTitleWords(String title) {
        if (title == null || title.isBlank()) return Collections.emptySet();
        Set<String> stopWords = Set.of("the", "and", "for", "with", "from", "that", "this", "in", "on", "of", "to", "a", "an", "by", "is", "are", "at");
        return Arrays.stream(title.toLowerCase().replaceAll("[^a-zA-Z0-9\\s]", " ").split("\\s+"))
                .filter(w -> w.length() > 2 && !stopWords.contains(w))
                .collect(Collectors.toSet());
    }
}
