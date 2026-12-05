package com.researchscope.service;

import com.researchscope.dto.AuthorDTO;
import com.researchscope.dto.PaperDTO;
import com.researchscope.entity.Paper;
import com.researchscope.entity.SavedPaper;
import com.researchscope.integration.ArxivAdapter;
import com.researchscope.repository.*;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class IngestionAndExportExtensionsTest {

    @Test
    void testArxivAtomXmlParsing() {
        ArxivAdapter adapter = new ArxivAdapter();
        String xml = """
                <?xml version="1.0" encoding="UTF-8"?>
                <feed xmlns="http://www.w3.org/2005/Atom">
                  <entry>
                    <id>http://arxiv.org/abs/2501.01234v1</id>
                    <published>2025-01-04T00:00:00Z</published>
                    <title>Scaling Sparse Autoencoders for Mechanistic Interpretability</title>
                    <summary>We investigate sparse dictionary learning across transformer layers.</summary>
                    <author><name>Alice Researcher</name></author>
                    <category term="cs.LG"/>
                    <link title="pdf" href="https://arxiv.org/pdf/2501.01234v1" type="application/pdf"/>
                  </entry>
                </feed>
                """;

        List<PaperDTO> parsed = adapter.parseAtomXml(xml);
        assertEquals(1, parsed.size());
        PaperDTO p = parsed.get(0);
        assertEquals("arXiv", p.getSource());
        assertEquals(2025, p.getPublicationYear());
        assertTrue(p.getIsOpenAccess());
        assertEquals("https://arxiv.org/pdf/2501.01234v1", p.getPdfUrl());
        assertEquals("Alice Researcher", p.getAuthors().get(0).getName());
        assertEquals("cs.LG", p.getTopics().get(0).getName());
    }

    @Test
    void testBibtexAndRisParsing() {
        BibtexRisImportService service = new BibtexRisImportService(
                new DuplicateDetectionService(),
                mock(DataIngestionService.class),
                mock(SavedPaperRepository.class)
        );

        String bib = """
                @article{vaswani2017attention,
                  title = {Attention Is All You Need},
                  author = {Vaswani, Ashish and Shazeer, Noam},
                  year = {2017},
                  journal = {Advances in Neural Information Processing Systems},
                  doi = {https://doi.org/10.5555/3295222.3295349}
                }
                """;
        List<PaperDTO> bibPapers = service.parseBibTeX(bib);
        assertEquals(1, bibPapers.size());
        assertEquals("10.5555/3295222.3295349", bibPapers.get(0).getDoi());
        assertEquals(2017, bibPapers.get(0).getPublicationYear());
        assertEquals(2, bibPapers.get(0).getAuthors().size());

        String ris = """
                TY  - JOUR
                TI  - Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks
                AU  - Lewis, Patrick
                PY  - 2020
                JO  - NeurIPS
                DO  - 10.48550/arXiv.2005.11401
                ER  -
                """;
        List<PaperDTO> risPapers = service.parseRis(ris);
        assertEquals(1, risPapers.size());
        assertEquals("NeurIPS", risPapers.get(0).getVenue());
        assertEquals(2020, risPapers.get(0).getPublicationYear());
    }

    @Test
    void testVenueNormalizationAndLatexMarkdownExports() {
        assertEquals("Proc. IEEE CVPR", PaperService.normalizeVenueName("Proceedings of the IEEE CVPR"));
        assertEquals("J. Machine Learning", PaperService.normalizeVenueName("Journal of  Machine Learning"));

        PaperService paperService = new PaperService(
                mock(PaperRepository.class), mock(AuthorRepository.class), mock(InstitutionRepository.class),
                mock(TopicRepository.class), mock(CountryRepository.class), mock(PaperAuthorRepository.class),
                mock(PaperInstitutionRepository.class), mock(PaperTopicRepository.class), mock(PaperCountryRepository.class),
                mock(PaperCitationRepository.class), mock(RelatedPaperRepository.class),
                mock(PaperReferenceRepository.class), mock(SavedPaperRepository.class)
        );

        PaperDTO dto = new PaperDTO();
        dto.setId("p1");
        dto.setTitle("Safe AI & Alignment_Survey");
        dto.setPublicationYear(2025);
        dto.setVenue("Nature AI");
        dto.setDoi("10.1038/safe-ai");
        AuthorDTO a = new AuthorDTO();
        a.setName("Ada Lovelace");
        dto.setAuthors(List.of(a));

        String md = paperService.generateMarkdownTable(List.of(dto), "Alignment Review");
        assertTrue(md.contains("# Alignment Review"));
        assertTrue(md.contains("10.1038/safe-ai"));

        String tex = paperService.generateLatexDocument(List.of(dto), "Alignment Survey");
        assertTrue(tex.contains("\\documentclass[11pt]{article}"));
        assertTrue(tex.contains("Safe AI \\& Alignment\\_Survey"));
        assertTrue(tex.contains("@article{AdaLovelace2025"));
    }

    @Test
    void testPrismaSummaryCalculation() {
        SavedPaperRepository savedRepo = mock(SavedPaperRepository.class);
        PaperRepository paperRepo = mock(PaperRepository.class);
        PaperService paperService = mock(PaperService.class);

        SavedPaper s1 = new SavedPaper("sp1", "u1", "p1", "Fav", "proj1", "COMPLETED", "", "");
        s1.setScreeningStatus("INCLUDED");
        SavedPaper s2 = new SavedPaper("sp2", "u1", "p2", "Fav", "proj1", "UNREAD", "", "");
        s2.setScreeningStatus("EXCLUDED");
        s2.setExclusionReason("Out of Scope");
        SavedPaper s3 = new SavedPaper("sp3", "u1", "p3", "Fav", "proj1", "UNREAD", "", "");
        s3.setScreeningStatus("UNSCREENED");

        when(savedRepo.findByUserIdAndProjectIdOrderBySavedAtDesc("u1", "proj1")).thenReturn(List.of(s1, s2, s3));
        Paper p1 = new Paper("p1", "P1", null, 2024, "V", "S");
        Paper p2 = new Paper("p2", "P2", null, 2024, "V", "S");
        Paper p3 = new Paper("p3", "P3", null, 2024, "V", "S");
        when(paperRepo.findAllById(List.of("p1", "p2", "p3"))).thenReturn(List.of(p1, p2, p3));

        PaperDTO d1 = new PaperDTO(); d1.setId("p1");
        PaperDTO d2 = new PaperDTO(); d2.setId("p2");
        PaperDTO d3 = new PaperDTO(); d3.setId("p3");
        when(paperService.toPaperDTOs(anyList())).thenReturn(List.of(d1, d2, d3));

        WorkspaceService ws = new WorkspaceService(
                mock(ResearchProjectRepository.class), savedRepo, mock(SavedSearchRepository.class),
                mock(SavedComparisonRepository.class), mock(SavedGapAnalysisRepository.class),
                paperRepo, paperService
        );

        Map<String, Object> summary = ws.getPrismaSummary("u1", "proj1");
        assertEquals(3L, summary.get("identified"));
        assertEquals(2L, summary.get("screened"));
        assertEquals(1L, summary.get("included"));
        assertEquals(1L, summary.get("excluded"));
        assertEquals(1L, summary.get("unscreened"));
    }
}
