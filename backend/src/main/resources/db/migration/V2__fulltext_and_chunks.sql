-- V2: Persisted PDF/Abstract Chunks for Vector RAG + MySQL FULLTEXT Search Index

CREATE TABLE IF NOT EXISTS paper_chunks (
    id VARCHAR(100) PRIMARY KEY,
    paper_id VARCHAR(100) NOT NULL,
    chunk_index INT NOT NULL DEFAULT 0,
    section_name VARCHAR(120) NOT NULL DEFAULT 'Abstract',
    content TEXT NOT NULL,
    embedding_json LONGTEXT,
    embedding_model VARCHAR(100) DEFAULT 'local-hybrid-tfidf-128',
    token_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_paper_chunks_paper (paper_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DROP PROCEDURE IF EXISTS rs_add_fulltext_index;
DELIMITER $$
CREATE PROCEDURE rs_add_fulltext_index()
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'papers'
          AND INDEX_NAME = 'ft_papers_title_abstract'
    ) THEN
        CREATE FULLTEXT INDEX ft_papers_title_abstract ON papers(title, abstract_text);
    END IF;
END$$
DELIMITER ;

CALL rs_add_fulltext_index();
DROP PROCEDURE IF EXISTS rs_add_fulltext_index;
