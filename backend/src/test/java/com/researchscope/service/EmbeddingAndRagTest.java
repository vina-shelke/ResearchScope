package com.researchscope.service;

import com.researchscope.dto.AuthorDTO;
import com.researchscope.dto.PaperDTO;
import com.researchscope.dto.SourceEvidenceDTO;
import com.researchscope.entity.PaperChunk;
import com.researchscope.repository.PaperChunkRepository;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class EmbeddingAndRagTest {

    @Test
    void testLocalHybridEmbeddingSimilarityRanksRelatedTextsHigher() {
        EmbeddingService embeddingService = new EmbeddingService();
        double[] queryVec = embeddingService.embed("large language model adversarial security").vector();
        double[] relatedVec = embeddingService.embed("Transformer language models face adversarial prompt security threats").vector();
        double[] unrelatedVec = embeddingService.embed("Marine algae photosynthesis under deep ocean hydrothermal vents").vector();

        double simRelated = embeddingService.cosineSimilarity(queryVec, relatedVec);
        double simUnrelated = embeddingService.cosineSimilarity(queryVec, unrelatedVec);

        assertTrue(simRelated > simUnrelated, "Expected related embedding similarity (" + simRelated + ") > unrelated (" + simUnrelated + ")");
        assertEquals(EmbeddingService.LOCAL_DIM, queryVec.length);

        String serialized = embeddingService.serialize(queryVec);
        double[] roundTrip = embeddingService.deserialize(serialized);
        assertEquals(queryVec.length, roundTrip.length);
        assertEquals(1.0, embeddingService.cosineSimilarity(queryVec, roundTrip), 1e-6);
    }

    @Test
    void testDocumentExtractionPersistsChunksAndRanksEvidence() {
        PaperChunkRepository chunkRepo = mock(PaperChunkRepository.class);
        when(chunkRepo.findByPaperIdOrderByChunkIndexAsc("p-rag-1")).thenReturn(Collections.emptyList());

        EmbeddingService embeddingService = new EmbeddingService();
        DocumentExtractionService service = new DocumentExtractionService(chunkRepo, embeddingService);

        PaperDTO paper = new PaperDTO();
        paper.setId("p-rag-1");
        paper.setTitle("Adversarial Defenses in Medical LLMs");
        paper.setPublicationYear(2025);
        paper.setIsOpenAccess(false);
        paper.setAbstractText("We propose a certified defense algorithm against prompt injection. Experimental results show 94% robustness across clinical benchmarks. However, inference latency increases slightly.");
        AuthorDTO a = new AuthorDTO();
        a.setName("Elena Vance");
        paper.setAuthors(List.of(a));

        List<SourceEvidenceDTO> evidence = service.buildSourceEvidence(paper, "prompt injection defense robustness");
        assertFalse(evidence.isEmpty());

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<PaperChunk>> captor = ArgumentCaptor.forClass(List.class);
        verify(chunkRepo, times(1)).saveAll(captor.capture());
        List<PaperChunk> savedChunks = captor.getValue();
        assertFalse(savedChunks.isEmpty());
        assertEquals("p-rag-1", savedChunks.get(0).getPaperId());
        assertNotNull(savedChunks.get(0).getEmbeddingJson());
    }
}
