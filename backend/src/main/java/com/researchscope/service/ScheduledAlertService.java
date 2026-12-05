package com.researchscope.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.researchscope.dto.PaperDTO;
import com.researchscope.entity.Paper;
import com.researchscope.entity.ResearchAlert;
import com.researchscope.repository.PaperRepository;
import com.researchscope.repository.ResearchAlertRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;

@Service
@ConditionalOnProperty(name = "researchscope.scheduling.enabled", havingValue = "true", matchIfMissing = true)
public class ScheduledAlertService {

    private static final Logger log = LoggerFactory.getLogger(ScheduledAlertService.class);

    private final ResearchAlertRepository alertRepository;
    private final PaperRepository paperRepository;
    private final DataIngestionService dataIngestionService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    public ScheduledAlertService(
            ResearchAlertRepository alertRepository,
            PaperRepository paperRepository,
            DataIngestionService dataIngestionService
    ) {
        this.alertRepository = alertRepository;
        this.paperRepository = paperRepository;
        this.dataIngestionService = dataIngestionService;
    }

    @Scheduled(fixedDelayString = "${researchscope.alerts.poll-interval-ms:1800000}", initialDelay = 60000)
    public void runScheduledAlertCheck() {
        List<ResearchAlert> activeAlerts = alertRepository.findByActiveTrue();
        if (activeAlerts.isEmpty()) {
            return;
        }
        log.info("Running scheduled alert check for {} active subscriptions", activeAlerts.size());
        for (ResearchAlert alert : activeAlerts) {
            if (isDueForCheck(alert)) {
                try {
                    checkSingleAlert(alert, true);
                } catch (Exception e) {
                    log.warn("Scheduled check failed for alert {}: {}", alert.getId(), e.getMessage());
                }
            }
        }
    }

    @Transactional
    public Map<String, Object> runAlertsForUserNow(String userId) {
        List<ResearchAlert> alerts = alertRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .filter(ResearchAlert::isActive)
                .toList();

        int processed = 0;
        int totalMatches = 0;
        List<Map<String, Object>> summaries = new ArrayList<>();

        for (ResearchAlert alert : alerts) {
            Map<String, Object> result = checkSingleAlert(alert, true);
            processed++;
            totalMatches += (int) result.getOrDefault("matchedCount", 0);
            summaries.add(result);
        }

        return Map.of(
                "checkedAlerts", processed,
                "totalMatches", totalMatches,
                "results", summaries,
                "checkedAt", LocalDateTime.now().toString()
        );
    }

    @Transactional
    public Map<String, Object> checkSingleAlert(ResearchAlert alert, boolean ingestExternal) {
        String query = alert.getQuery();
        int ingestedCount = 0;

        if (ingestExternal && query != null && !query.isBlank()) {
            try {
                List<PaperDTO> ingested = dataIngestionService.ingestResearchTopic(query.trim());
                ingestedCount = ingested != null ? ingested.size() : 0;
            } catch (Exception e) {
                log.debug("External alert ingestion skipped/failed for '{}': {}", query, e.getMessage());
            }
        }

        List<Paper> matches = paperRepository.findTopCitedPapersByQuery(query, PageRequest.of(0, 5));
        List<Map<String, Object>> compactMatches = matches.stream().map(p -> {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("paperId", p.getId());
            item.put("title", p.getTitle());
            item.put("year", p.getPublicationYear());
            item.put("venue", p.getVenue());
            item.put("citationCount", p.getCitationCount());
            item.put("doi", p.getDoi());
            return item;
        }).toList();

        try {
            alert.setLastMatchedPapersJson(objectMapper.writeValueAsString(compactMatches));
        } catch (Exception ignored) {}
        alert.setLastCheckedCount(compactMatches.size());
        alert.setLastNotifiedAt(LocalDateTime.now());
        alertRepository.save(alert);

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("alertId", alert.getId());
        summary.put("query", query);
        summary.put("ingestedCount", ingestedCount);
        summary.put("matchedCount", compactMatches.size());
        summary.put("matches", compactMatches);
        return summary;
    }

    boolean isDueForCheck(ResearchAlert alert) {
        if (alert.getLastNotifiedAt() == null) {
            return true;
        }
        Duration elapsed = Duration.between(alert.getLastNotifiedAt(), LocalDateTime.now());
        String freq = alert.getFrequency() != null ? alert.getFrequency().toUpperCase() : "WEEKLY";
        return switch (freq) {
            case "REALTIME" -> elapsed.toMinutes() >= 30;
            case "DAILY" -> elapsed.toHours() >= 24;
            default -> elapsed.toDays() >= 7;
        };
    }
}
