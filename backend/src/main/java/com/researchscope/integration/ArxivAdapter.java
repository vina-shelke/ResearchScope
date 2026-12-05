package com.researchscope.integration;

import com.researchscope.dto.AuthorDTO;
import com.researchscope.dto.PaperDTO;
import com.researchscope.dto.TopicDTO;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import org.xml.sax.InputSource;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.StringReader;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Component
public class ArxivAdapter {

    private static final Logger log = LoggerFactory.getLogger(ArxivAdapter.class);
    private final RestTemplate restTemplate;

    @Value("${scholarly.arxiv.base-url:https://export.arxiv.org/api/query}")
    private String baseUrl;

    public ArxivAdapter() {
        org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(10000);
        this.restTemplate = new RestTemplate(factory);
    }

    public List<PaperDTO> searchWorks(String query, int limit) {
        if (query == null || query.isBlank()) return List.of();
        try {
            String encoded = URLEncoder.encode(query.trim(), StandardCharsets.UTF_8);
            String url = String.format("%s?search_query=all:%s&start=0&max_results=%d", baseUrl, encoded, Math.min(limit, 25));
            String xml = restTemplate.getForObject(url, String.class);
            return parseAtomXml(xml);
        } catch (Exception e) {
            log.warn("Error querying arXiv API: {}", e.getMessage());
            return List.of();
        }
    }

    public List<PaperDTO> parseAtomXml(String xml) {
        List<PaperDTO> results = new ArrayList<>();
        if (xml == null || xml.isBlank()) return results;
        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            factory.setNamespaceAware(true);

            Document doc = factory.newDocumentBuilder().parse(new InputSource(new StringReader(xml)));
            NodeList entries = doc.getElementsByTagName("entry");

            for (int i = 0; i < entries.getLength(); i++) {
                Element entry = (Element) entries.item(i);
                String title = textOf(entry, "title").replaceAll("\\s+", " ").trim();
                if (title.isBlank()) continue;

                PaperDTO paper = new PaperDTO();
                String rawId = textOf(entry, "id").trim();
                paper.setId("arxiv_" + UUID.nameUUIDFromBytes(rawId.getBytes(StandardCharsets.UTF_8)).toString().substring(0, 12));
                paper.setSourceId(rawId);
                paper.setSource("arXiv");
                paper.setTitle(title);

                String summary = textOf(entry, "summary").replaceAll("\\s+", " ").trim();
                paper.setAbstractText(!summary.isBlank() ? summary : "Abstract not available for this preprint.");

                String published = textOf(entry, "published").trim();
                if (published.length() >= 4) {
                    try {
                        paper.setPublicationYear(Integer.parseInt(published.substring(0, 4)));
                        paper.setPublicationDate(published.substring(0, Math.min(10, published.length())));
                    } catch (NumberFormatException ignored) {}
                }

                paper.setVenue("arXiv Preprint");
                paper.setNormalizedVenue("arXiv Preprint");
                paper.setPaperType("Preprint");
                paper.setUrl(rawId);
                paper.setIsOpenAccess(true);

                // Extract PDF link if present
                NodeList links = entry.getElementsByTagName("link");
                for (int l = 0; l < links.getLength(); l++) {
                    Element link = (Element) links.item(l);
                    String type = link.getAttribute("type");
                    String titleAttr = link.getAttribute("title");
                    String href = link.getAttribute("href");
                    if ("pdf".equalsIgnoreCase(titleAttr) || "application/pdf".equalsIgnoreCase(type)) {
                        paper.setPdfUrl(href);
                        break;
                    }
                }
                if ((paper.getPdfUrl() == null || paper.getPdfUrl().isBlank()) && rawId.contains("/abs/")) {
                    paper.setPdfUrl(rawId.replace("/abs/", "/pdf/") + ".pdf");
                }

                // Extract optional arXiv DOI element
                String doi = textOf(entry, "doi");
                if (!doi.isBlank()) {
                    paper.setDoi(doi.trim());
                }

                // Extract authors
                NodeList authorNodes = entry.getElementsByTagName("author");
                List<AuthorDTO> authors = new ArrayList<>();
                for (int a = 0; a < authorNodes.getLength(); a++) {
                    Element authorEl = (Element) authorNodes.item(a);
                    String name = textOf(authorEl, "name").trim();
                    if (!name.isBlank()) {
                        String aid = "auth_" + UUID.nameUUIDFromBytes(name.toLowerCase().getBytes(StandardCharsets.UTF_8)).toString().substring(0, 12);
                        authors.add(new AuthorDTO(aid, name, null, 0, 0));
                    }
                }
                paper.setAuthors(authors);

                // Extract primary category as Topic
                NodeList categories = entry.getElementsByTagName("category");
                List<TopicDTO> topics = new ArrayList<>();
                if (categories.getLength() > 0) {
                    String term = ((Element) categories.item(0)).getAttribute("term");
                    if (term != null && !term.isBlank()) {
                        String tid = "topic_" + UUID.nameUUIDFromBytes(term.toLowerCase().getBytes(StandardCharsets.UTF_8)).toString().substring(0, 10);
                        topics.add(new TopicDTO(tid, term, "arXiv Category", 1));
                    }
                }
                paper.setTopics(topics);

                results.add(paper);
            }
        } catch (Exception e) {
            log.warn("Failed to parse arXiv XML payload: {}", e.getMessage());
        }
        return results;
    }

    private String textOf(Element parent, String tagName) {
        NodeList nodes = parent.getElementsByTagName(tagName);
        if (nodes.getLength() == 0) {
            nodes = parent.getElementsByTagNameNS("*", tagName);
        }
        if (nodes.getLength() > 0 && nodes.item(0).getTextContent() != null) {
            return nodes.item(0).getTextContent();
        }
        return "";
    }
}
