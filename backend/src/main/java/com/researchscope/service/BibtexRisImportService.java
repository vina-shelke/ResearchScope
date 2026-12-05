package com.researchscope.service;

import com.researchscope.dto.AuthorDTO;
import com.researchscope.dto.PaperDTO;
import com.researchscope.entity.SavedPaper;
import com.researchscope.repository.SavedPaperRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class BibtexRisImportService {

    private final DuplicateDetectionService duplicateDetectionService;
    private final DataIngestionService dataIngestionService;
    private final SavedPaperRepository savedPaperRepository;

    public BibtexRisImportService(
            DuplicateDetectionService duplicateDetectionService,
            DataIngestionService dataIngestionService,
            SavedPaperRepository savedPaperRepository
    ) {
        this.duplicateDetectionService = duplicateDetectionService;
        this.dataIngestionService = dataIngestionService;
        this.savedPaperRepository = savedPaperRepository;
    }

    @Transactional
    public Map<String, Object> importContent(String rawContent, String userId, String projectId) {
        if (rawContent == null || rawContent.isBlank()) {
            throw new IllegalArgumentException("Import content cannot be empty");
        }

        List<PaperDTO> parsed;
        String trimmed = rawContent.trim();
        String format;
        if (trimmed.startsWith("@") || trimmed.contains("@article{") || trimmed.contains("@inproceedings{")) {
            format = "BIBTEX";
            parsed = parseBibTeX(trimmed);
        } else {
            format = "RIS";
            parsed = parseRis(trimmed);
        }

        List<PaperDTO> deduplicated = duplicateDetectionService.deduplicateAndMerge(parsed);
        List<PaperDTO> persisted = new ArrayList<>();
        for (PaperDTO dto : deduplicated) {
            dataIngestionService.savePaperEntityGraph(dto);
            persisted.add(dto);

            if (userId != null && !userId.isBlank() && projectId != null && !projectId.isBlank()) {
                Optional<SavedPaper> existing = savedPaperRepository.findByUserIdAndPaperId(userId, dto.getId());
                if (existing.isEmpty()) {
                    SavedPaper sp = new SavedPaper(
                            "sp_" + UUID.randomUUID().toString().substring(0, 8),
                            userId,
                            dto.getId(),
                            "Imported",
                            projectId,
                            "UNREAD",
                            format.toLowerCase(),
                            null
                    );
                    savedPaperRepository.save(sp);
                }
            }
        }

        return Map.of(
                "format", format,
                "parsedCount", parsed.size(),
                "importedCount", persisted.size(),
                "papers", persisted
        );
    }

    public List<PaperDTO> parseBibTeX(String content) {
        List<PaperDTO> papers = new ArrayList<>();
        // Split entries starting with @type{
        String[] blocks = content.split("(?=@[a-zA-Z]+\\s*[{(])");
        for (String block : blocks) {
            String entry = block.trim();
            if (!entry.startsWith("@")) continue;

            Map<String, String> fields = new LinkedHashMap<>();
            Matcher fieldMatcher = Pattern.compile("(?is)([a-zA-Z_-]+)\\s*=\\s*(?:\\{((?:[^{}]|\\{[^{}]*\\})*)\\}|\"([^\"]*)\"|(\\d+))").matcher(entry);
            while (fieldMatcher.find()) {
                String key = fieldMatcher.group(1).toLowerCase().trim();
                String val = fieldMatcher.group(2) != null ? fieldMatcher.group(2)
                        : (fieldMatcher.group(3) != null ? fieldMatcher.group(3) : fieldMatcher.group(4));
                if (val != null) {
                    fields.put(key, val.replaceAll("\\s+", " ").trim());
                }
            }

            String title = fields.get("title");
            if (title == null || title.isBlank()) continue;

            PaperDTO dto = new PaperDTO();
            dto.setTitle(title);
            dto.setSource("BibTeX Import");
            dto.setDoi(PaperService.normalizeDoi(fields.get("doi")));
            dto.setAbstractText(fields.getOrDefault("abstract", "Imported from BibTeX bibliography."));
            dto.setVenue(fields.getOrDefault("journal", fields.get("booktitle")));
            dto.setIssn(fields.get("issn"));
            dto.setPublisher(fields.get("publisher"));
            dto.setUrl(fields.get("url"));

            String yearStr = fields.get("year");
            if (yearStr != null && yearStr.matches(".*\\d{4}.*")) {
                Matcher ym = Pattern.compile("(\\d{4})").matcher(yearStr);
                if (ym.find()) {
                    dto.setPublicationYear(Integer.parseInt(ym.group(1)));
                }
            }

            if (fields.containsKey("author")) {
                String[] authorNames = fields.get("author").split("\\s+and\\s+");
                for (String aName : authorNames) {
                    String clean = aName.trim();
                    if (!clean.isBlank()) {
                        String aid = "auth_" + UUID.nameUUIDFromBytes(clean.toLowerCase().getBytes(StandardCharsets.UTF_8)).toString().substring(0, 12);
                        dto.getAuthors().add(new AuthorDTO(aid, clean, null, 0, 0));
                    }
                }
            }

            assignDeterministicId(dto);
            papers.add(dto);
        }
        return papers;
    }

    public List<PaperDTO> parseRis(String content) {
        List<PaperDTO> papers = new ArrayList<>();
        String[] records = content.split("(?m)^ER\\s*-.*$");
        for (String record : records) {
            if (record.isBlank()) continue;
            PaperDTO dto = new PaperDTO();
            dto.setSource("RIS Import");

            String[] lines = record.split("\\r?\\n");
            for (String line : lines) {
                Matcher m = Pattern.compile("^([A-Z0-9]{2})\\s*-\\s*(.*)$").matcher(line.trim());
                if (!m.matches()) continue;
                String tag = m.group(1);
                String val = m.group(2).trim();
                if (val.isBlank()) continue;

                switch (tag) {
                    case "TI", "T1" -> dto.setTitle(val);
                    case "AU", "A1" -> {
                        String aid = "auth_" + UUID.nameUUIDFromBytes(val.toLowerCase().getBytes(StandardCharsets.UTF_8)).toString().substring(0, 12);
                        dto.getAuthors().add(new AuthorDTO(aid, val, null, 0, 0));
                    }
                    case "PY", "Y1" -> {
                        Matcher ym = Pattern.compile("(\\d{4})").matcher(val);
                        if (ym.find()) dto.setPublicationYear(Integer.parseInt(ym.group(1)));
                    }
                    case "JO", "JF", "T2" -> {
                        if (dto.getVenue() == null) dto.setVenue(val);
                    }
                    case "DO" -> dto.setDoi(PaperService.normalizeDoi(val));
                    case "AB", "N2" -> dto.setAbstractText(val);
                    case "UR" -> dto.setUrl(val);
                    case "SN" -> dto.setIssn(val);
                    case "PB" -> dto.setPublisher(val);
                    default -> {}
                }
            }

            if (dto.getTitle() != null && !dto.getTitle().isBlank()) {
                if (dto.getAbstractText() == null) {
                    dto.setAbstractText("Imported from RIS bibliography.");
                }
                assignDeterministicId(dto);
                papers.add(dto);
            }
        }
        return papers;
    }

    private void assignDeterministicId(PaperDTO dto) {
        if (dto.getDoi() != null && !dto.getDoi().isBlank()) {
            dto.setId(UUID.nameUUIDFromBytes(("doi:" + dto.getDoi().toLowerCase()).getBytes(StandardCharsets.UTF_8)).toString());
        } else {
            dto.setId(UUID.nameUUIDFromBytes(("title:" + dto.getTitle().toLowerCase()).getBytes(StandardCharsets.UTF_8)).toString());
        }
    }
}
