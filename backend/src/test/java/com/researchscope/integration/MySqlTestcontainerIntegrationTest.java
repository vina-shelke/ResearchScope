package com.researchscope.integration;

import com.researchscope.entity.Paper;
import com.researchscope.repository.PaperRepository;
import com.researchscope.service.PaperService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.MySQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.junit.jupiter.api.Assertions.*;

@Testcontainers(disabledWithoutDocker = true)
@SpringBootTest(properties = {
    "researchscope.scheduling.enabled=false"
})
class MySqlTestcontainerIntegrationTest {

    @Container
    static MySQLContainer<?> mysql = new MySQLContainer<>("mysql:8.4")
            .withDatabaseName("researchscope_test")
            .withUsername("test")
            .withPassword("test");

    @DynamicPropertySource
    static void registerProps(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
        registry.add("spring.datasource.driver-class-name", () -> "com.mysql.cj.jdbc.Driver");
        registry.add("spring.flyway.enabled", () -> "true");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
    }

    @Autowired
    private PaperRepository paperRepository;

    @Autowired
    private PaperService paperService;

    @Test
    void testFlywaySchemaAndMysqlFullTextSearch() {
        Paper p = new Paper("tc_p1", "Transformer Mechanistic Interpretability in Large Language Models", "10.1000/tc1", 2025, "ICLR", "arXiv");
        p.setAbstractText("We analyze sparse circuits in transformer language models to uncover interpretable reasoning heads.");
        paperRepository.save(p);

        Page<Paper> results = paperRepository.fullTextSearch("transformer interpretability", PageRequest.of(0, 10));
        assertTrue(results.getTotalElements() >= 1);
        assertEquals("tc_p1", paperService.searchPapersExtended("transformer interpretability", null, null, null, null, null, null, null, "relevance", "desc", 0, 10).getContent().get(0).getId());
    }
}
