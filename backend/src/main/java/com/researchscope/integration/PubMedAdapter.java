package com.researchscope.integration;

import com.researchscope.dto.AuthorDTO;
import com.researchscope.dto.PaperDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Component
public class PubMedAdapter {

    private static final Logger log = LoggerFactory.getLogger(PubMedAdapter.class);
    private final RestTemplate restTemplate;

    @Value("${scholarly.pubmed.base-url:https://eutils.ncbi.nlm.nih.gov/entrez/eutils}")
    private String baseUrl;

    public PubMedAdapter() {
        org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(10000);
        this.restTemplate = new RestTemplate(factory);
    }

    @SuppressWarnings("unchecked")
    public List<PaperDTO> searchWorks(String query, int limit) {
        if (query == null || query.isBlank()) return List.of();
        List<PaperDTO> results = new ArrayList<>();
        try {
            String encoded = URLEncoder.encode(query.trim(), StandardCharsets.UTF_8);
            String searchUrl = String.format("%s/esearch.fcgi?db=pubmed&term=%s&retmax=%d&retmode=json",
                    baseUrl, encoded, Math.min(limit, 20));

            Map<String, Object> searchResp = restTemplate.getForObject(searchUrl, Map.class);
            if (searchResp == null || !(searchResp.get("esearchresult") instanceof Map<?, ?> esearch)) {
                return results;
            }
            Object idListObj = esearch.get("idlist");
            if (!(idListObj instanceof List<?> idList) || idList.isEmpty()) {
                return results;
            }

            String joinedIds = idList.stream().map(Object::toString).reduce((a, b) -> a + "," + b).orElse("");
            String summaryUrl = String.format("%s/esummary.fcgi?db=pubmed&id=%s&retmode=json", baseUrl, joinedIds);
            Map<String, Object> summaryResp = restTemplate.getForObject(summaryUrl, Map.class);
            if (summaryResp == null || !(summaryResp.get("result") instanceof Map<?, ?> resultMap)) {
                return results;
            }

            for (Object idObj : idList) {
                String pmid = idObj.toString();
                Object itemObj = resultMap.get(pmid);
                if (itemObj instanceof Map<?, ?> item) {
                    PaperDTO dto = mapPubMedItem(pmid, (Map<String, Object>) item);
                    if (dto != null) {
                        results.add(dto);
                    }
                }
            }
        } catch (Exception e) {
            log.warn("Error querying PubMed E-utilities API: {}", e.getMessage());
        }
        return results;
    }

    @SuppressWarnings("unchecked")
    private PaperDTO mapPubMedItem(String pmid, Map<String, Object> item) {
        Object titleObj = item.get("title");
        if (titleObj == null) return null;
        String title = titleObj.toString().replaceAll("\\.$", "").trim();
        if (title.isBlank()) return null;

        PaperDTO paper = new PaperDTO();
        paper.setId("pmid_" + pmid);
        paper.setSourceId("PMID:" + pmid);
        paper.setSource("PubMed");
        paper.setTitle(title);
        paper.setUrl("https://pubmed.ncbi.nlm.nih.gov/" + pmid + "/");
        paper.setPaperType("Journal Article");

        Object pubDateObj = item.get("pubdate");
        if (pubDateObj != null) {
            String pubDate = pubDateObj.toString().trim();
            paper.setPublicationDate(pubDate);
            if (pubDate.length() >= 4 && pubDate.substring(0, 4).matches("\\d{4}")) {
                paper.setPublicationYear(Integer.parseInt(pubDate.substring(0, 4)));
            }
        }

        Object sourceObj = item.get("fulljournalname");
        if (sourceObj == null) sourceObj = item.get("source");
        if (sourceObj != null) {
            String venue = sourceObj.toString().trim();
            paper.setVenue(venue);
            paper.setNormalizedVenue(venue);
        }

        Object issnObj = item.get("issn");
        if (issnObj != null) {
            paper.setIssn(issnObj.toString().trim());
        }

        Object articleIdsObj = item.get("articleids");
        if (articleIdsObj instanceof List<?> aidList) {
            for (Object aid : aidList) {
                if (aid instanceof Map<?, ?> aidMap) {
                    if ("doi".equalsIgnoreCase(String.valueOf(aidMap.get("idtype")))) {
                        paper.setDoi(String.valueOf(aidMap.get("value")));
                    } else if ("pmc".equalsIgnoreCase(String.valueOf(aidMap.get("idtype")))) {
                        paper.setIsOpenAccess(true);
                        String pmcid = String.valueOf(aidMap.get("value"));
                        paper.setPdfUrl("https://www.ncbi.nlm.nih.gov/pmc/articles/" + pmcid + "/pdf/");
                    }
                }
            }
        }

        Object authorsObj = item.get("authors");
        List<AuthorDTO> authors = new ArrayList<>();
        if (authorsObj instanceof List<?> authorList) {
            for (Object a : authorList) {
                if (a instanceof Map<?, ?> aMap && aMap.get("name") != null) {
                    String name = aMap.get("name").toString().trim();
                    if (!name.isBlank()) {
                        String aid = "auth_" + UUID.nameUUIDFromBytes(name.toLowerCase().getBytes(StandardCharsets.UTF_8)).toString().substring(0, 12);
                        authors.add(new AuthorDTO(aid, name, null, 0, 0));
                    }
                }
            }
        }
        paper.setAuthors(authors);
        paper.setAbstractText("Indexed via PubMed (PMID: " + pmid + "). Follow the PubMed/DOI link for full text and abstracts.");
        return paper;
    }
}
