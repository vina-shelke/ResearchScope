package com.researchscope.integration;

import com.researchscope.dto.PaperDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Component
public class UnpaywallAdapter {

    private static final Logger log = LoggerFactory.getLogger(UnpaywallAdapter.class);
    private final RestTemplate restTemplate;

    @Value("${scholarly.unpaywall.base-url:https://api.unpaywall.org/v2}")
    private String baseUrl;

    @Value("${scholarly.unpaywall.email:researchscope@example.org}")
    private String email;

    public UnpaywallAdapter() {
        org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(3000);
        factory.setReadTimeout(5000);
        this.restTemplate = new RestTemplate(factory);
    }

    @SuppressWarnings("unchecked")
    public void enrichOpenAccess(PaperDTO paper) {
        if (paper == null || paper.getDoi() == null || paper.getDoi().isBlank()) return;
        if (Boolean.TRUE.equals(paper.getIsOpenAccess()) && paper.getPdfUrl() != null && !paper.getPdfUrl().isBlank()) {
            return;
        }
        try {
            String encodedDoi = URLEncoder.encode(paper.getDoi().trim(), StandardCharsets.UTF_8);
            String encodedEmail = URLEncoder.encode(email, StandardCharsets.UTF_8);
            String url = String.format("%s/%s?email=%s", baseUrl, encodedDoi, encodedEmail);
            Map<String, Object> resp = restTemplate.getForObject(url, Map.class);
            if (resp == null) return;

            if (Boolean.TRUE.equals(resp.get("is_oa"))) {
                paper.setIsOpenAccess(true);
            }
            if (resp.get("best_oa_location") instanceof Map<?, ?> bestOa) {
                Object pdfUrl = bestOa.get("url_for_pdf");
                if (pdfUrl == null) pdfUrl = bestOa.get("url");
                if (pdfUrl != null && !pdfUrl.toString().isBlank()) {
                    paper.setPdfUrl(pdfUrl.toString());
                    paper.setIsOpenAccess(true);
                }
            }
        } catch (Exception e) {
            log.debug("Unpaywall enrichment skipped for DOI {}: {}", paper.getDoi(), e.getMessage());
        }
    }
}
