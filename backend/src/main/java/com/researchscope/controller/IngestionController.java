package com.researchscope.controller;

import com.researchscope.config.AuthContext;
import com.researchscope.dto.IngestionJobDTO;
import com.researchscope.dto.PaperDTO;
import com.researchscope.service.BibtexRisImportService;
import com.researchscope.service.DataIngestionService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/ingestion")
public class IngestionController {

    private final DataIngestionService dataIngestionService;
    private final BibtexRisImportService bibtexRisImportService;
    private final AuthContext authContext;

    public IngestionController(
            DataIngestionService dataIngestionService,
            BibtexRisImportService bibtexRisImportService,
            AuthContext authContext
    ) {
        this.dataIngestionService = dataIngestionService;
        this.bibtexRisImportService = bibtexRisImportService;
        this.authContext = authContext;
    }

    @PostMapping("/jobs")
    public ResponseEntity<IngestionJobDTO> triggerAsyncIngestion(@RequestParam("q") String query) {
        if (query == null || query.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        IngestionJobDTO job = dataIngestionService.startAsyncIngestion(query.trim());
        return ResponseEntity.status(HttpStatus.ACCEPTED).body(job);
    }

    @GetMapping("/jobs/{id}")
    public ResponseEntity<IngestionJobDTO> getJobStatus(@PathVariable("id") String id) {
        return dataIngestionService.getJobById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/jobs")
    public ResponseEntity<List<IngestionJobDTO>> getRecentJobs() {
        return ResponseEntity.ok(dataIngestionService.getRecentJobs());
    }

    @PostMapping("/sync")
    public ResponseEntity<List<PaperDTO>> triggerSyncIngestion(@RequestParam("q") String query) {
        if (query == null || query.isBlank()) {
            return ResponseEntity.badRequest().build();
        }
        List<PaperDTO> papers = dataIngestionService.ingestResearchTopic(query.trim());
        return ResponseEntity.ok(papers);
    }

    @PostMapping("/import")
    public ResponseEntity<Map<String, Object>> importBibliography(
            @RequestBody Map<String, String> payload,
            HttpServletRequest request
    ) {
        String content = payload != null ? payload.get("content") : null;
        String projectId = payload != null ? payload.get("projectId") : null;
        if (content == null || content.isBlank()) {
            throw new IllegalArgumentException("BibTeX or RIS content is required");
        }
        String userId = authContext.getCurrentUserId(request);
        return ResponseEntity.ok(bibtexRisImportService.importContent(content, userId, projectId));
    }
}
