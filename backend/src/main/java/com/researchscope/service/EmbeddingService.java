package com.researchscope.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.*;

@Service
public class EmbeddingService {

    private static final Logger log = LoggerFactory.getLogger(EmbeddingService.class);
    public static final int LOCAL_DIM = 128;
    public static final String LOCAL_MODEL = "local-hybrid-tfidf-128";

    private final ObjectMapper objectMapper = new ObjectMapper();
    private final RestTemplate restTemplate;

    @Value("${ai.assistant.gemini-api-key:${GEMINI_API_KEY:}}")
    private String geminiApiKey;

    @Value("${ai.assistant.openai-api-key:${OPENAI_API_KEY:}}")
    private String openaiApiKey;

    private static final Map<String, List<String>> SYNONYMS = Map.of(
            "llm", List.of("large", "language", "model", "transformer", "generative"),
            "security", List.of("cybersecurity", "privacy", "vulnerability", "adversarial"),
            "cybersecurity", List.of("security", "privacy", "threat", "adversarial"),
            "healthcare", List.of("medical", "clinical", "patient", "biomedical"),
            "education", List.of("learning", "student", "pedagogy", "teaching")
    );

    public EmbeddingService() {
        org.springframework.http.client.SimpleClientHttpRequestFactory factory = new org.springframework.http.client.SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(4000);
        factory.setReadTimeout(8000);
        this.restTemplate = new RestTemplate(factory);
    }

    public EmbeddingResult embed(String text) {
        if (text == null || text.isBlank()) {
            return new EmbeddingResult(LOCAL_MODEL, new double[LOCAL_DIM]);
        }

        String truncated = text.length() > 4000 ? text.substring(0, 4000) : text;

        if (geminiApiKey != null && !geminiApiKey.isBlank()) {
            try {
                double[] vec = callGeminiEmbedding(truncated);
                if (vec != null && vec.length > 0) {
                    return new EmbeddingResult("gemini-text-embedding-004", vec);
                }
            } catch (Exception e) {
                log.debug("Gemini embedding unavailable, falling back to local vector: {}", e.getMessage());
            }
        }

        if (openaiApiKey != null && !openaiApiKey.isBlank()) {
            try {
                double[] vec = callOpenAiEmbedding(truncated);
                if (vec != null && vec.length > 0) {
                    return new EmbeddingResult("openai-text-embedding-3-small", vec);
                }
            } catch (Exception e) {
                log.debug("OpenAI embedding unavailable, falling back to local vector: {}", e.getMessage());
            }
        }

        return new EmbeddingResult(LOCAL_MODEL, computeLocalHybridVector(truncated));
    }

    public double[] computeLocalHybridVector(String text) {
        double[] vector = new double[LOCAL_DIM];
        if (text == null || text.isBlank()) {
            return vector;
        }

        String normalized = text.toLowerCase().replaceAll("[^a-z0-9\\s]", " ");
        String[] rawTokens = normalized.trim().split("\\s+");
        List<String> tokens = new ArrayList<>();
        for (String t : rawTokens) {
            if (t.length() >= 2) {
                tokens.add(t);
            }
        }

        for (int i = 0; i < tokens.size(); i++) {
            String tok = tokens.get(i);
            addHashedFeature(vector, tok, 1.0);

            List<String> syns = SYNONYMS.get(tok);
            if (syns != null) {
                for (String syn : syns) {
                    addHashedFeature(vector, syn, 0.45);
                }
            }

            if (i + 1 < tokens.size()) {
                addHashedFeature(vector, tok + "_" + tokens.get(i + 1), 1.25);
            }

            // Character 4-grams capture morphological stems ("adversarial" ~ "adversary")
            if (tok.length() >= 5) {
                for (int c = 0; c <= tok.length() - 4; c++) {
                    addHashedFeature(vector, "#" + tok.substring(c, c + 4), 0.25);
                }
            }
        }

        return l2Normalize(vector);
    }

    public double cosineSimilarity(double[] a, double[] b) {
        if (a == null || b == null || a.length == 0 || a.length != b.length) {
            return 0.0;
        }
        double dot = 0.0;
        double normA = 0.0;
        double normB = 0.0;
        for (int i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }
        double denom = Math.sqrt(normA) * Math.sqrt(normB);
        return denom > 1e-12 ? Math.max(0.0, Math.min(1.0, dot / denom)) : 0.0;
    }

    public String serialize(double[] vec) {
        try {
            return objectMapper.writeValueAsString(vec);
        } catch (Exception e) {
            return "[]";
        }
    }

    public double[] deserialize(String json) {
        if (json == null || json.isBlank()) return new double[0];
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return new double[0];
        }
    }

    private void addHashedFeature(double[] vec, String feature, double weight) {
        int h = feature.hashCode();
        int idx = Math.floorMod(h, vec.length);
        double sign = ((h & 1) == 0) ? 1.0 : -1.0;
        vec[idx] += sign * weight;
    }

    private double[] l2Normalize(double[] vec) {
        double sumSq = 0.0;
        for (double v : vec) sumSq += v * v;
        double norm = Math.sqrt(sumSq);
        if (norm > 1e-12) {
            for (int i = 0; i < vec.length; i++) {
                vec[i] /= norm;
            }
        }
        return vec;
    }

    @SuppressWarnings("unchecked")
    private double[] callGeminiEmbedding(String text) {
        String url = "https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key=" + geminiApiKey;
        Map<String, Object> body = Map.of(
                "model", "models/text-embedding-004",
                "content", Map.of("parts", List.of(Map.of("text", text)))
        );
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<Map> resp = restTemplate.postForEntity(url, new HttpEntity<>(body, headers), Map.class);
        Map<String, Object> respBody = resp.getBody();
        if (respBody != null && respBody.get("embedding") instanceof Map<?, ?> embMap) {
            Object vals = embMap.get("values");
            if (vals instanceof List<?> list && !list.isEmpty()) {
                double[] arr = new double[list.size()];
                for (int i = 0; i < list.size(); i++) {
                    arr[i] = ((Number) list.get(i)).doubleValue();
                }
                return arr;
            }
        }
        return null;
    }

    @SuppressWarnings("unchecked")
    private double[] callOpenAiEmbedding(String text) {
        String url = "https://api.openai.com/v1/embeddings";
        Map<String, Object> body = Map.of(
                "model", "text-embedding-3-small",
                "input", text
        );
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(openaiApiKey);
        ResponseEntity<Map> resp = restTemplate.postForEntity(url, new HttpEntity<>(body, headers), Map.class);
        Map<String, Object> respBody = resp.getBody();
        if (respBody != null && respBody.get("data") instanceof List<?> dataList && !dataList.isEmpty()) {
            Object first = dataList.get(0);
            if (first instanceof Map<?, ?> firstMap && firstMap.get("embedding") instanceof List<?> list) {
                double[] arr = new double[list.size()];
                for (int i = 0; i < list.size(); i++) {
                    arr[i] = ((Number) list.get(i)).doubleValue();
                }
                return arr;
            }
        }
        return null;
    }

    public record EmbeddingResult(String model, double[] vector) {}
}
