-- V1 Baseline Schema for ResearchScope (MySQL 8+)
-- Safe for both fresh deployments and Flyway baseline-on-migrate of existing databases

CREATE TABLE IF NOT EXISTS countries (
    code VARCHAR(10) PRIMARY KEY,
    name VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS institutions (
    id VARCHAR(100) PRIMARY KEY,
    openalex_id VARCHAR(150),
    name VARCHAR(255) NOT NULL,
    country_code VARCHAR(10),
    paper_count INT DEFAULT 0,
    ror_id VARCHAR(100),
    institution_type VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS authors (
    id VARCHAR(100) PRIMARY KEY,
    openalex_id VARCHAR(150),
    name VARCHAR(255) NOT NULL,
    paper_count INT DEFAULT 0,
    citation_count INT DEFAULT 0,
    orcid VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS author_institutions (
    author_id VARCHAR(100) NOT NULL,
    institution_id VARCHAR(100) NOT NULL,
    PRIMARY KEY (author_id, institution_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS topics (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    category VARCHAR(150),
    paper_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS papers (
    id VARCHAR(100) PRIMARY KEY,
    doi VARCHAR(255),
    title VARCHAR(500) NOT NULL,
    abstract_text TEXT,
    publication_year INT,
    publication_date VARCHAR(50),
    venue VARCHAR(255),
    citation_count INT DEFAULT 0,
    source VARCHAR(100),
    source_id VARCHAR(255),
    url VARCHAR(500),
    is_open_access BOOLEAN DEFAULT FALSE,
    pdf_url VARCHAR(500),
    paper_type VARCHAR(100),
    publisher VARCHAR(255),
    is_retracted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_papers_doi (doi),
    INDEX idx_papers_year (publication_year),
    INDEX idx_papers_source (source)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS paper_authors (
    paper_id VARCHAR(100) NOT NULL,
    author_id VARCHAR(100) NOT NULL,
    author_order INT DEFAULT 0,
    PRIMARY KEY (paper_id, author_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS paper_institutions (
    paper_id VARCHAR(100) NOT NULL,
    institution_id VARCHAR(100) NOT NULL,
    PRIMARY KEY (paper_id, institution_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS paper_topics (
    paper_id VARCHAR(100) NOT NULL,
    topic_id VARCHAR(100) NOT NULL,
    PRIMARY KEY (paper_id, topic_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS paper_countries (
    paper_id VARCHAR(100) NOT NULL,
    country_code VARCHAR(10) NOT NULL,
    PRIMARY KEY (paper_id, country_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS paper_citations (
    citing_paper_id VARCHAR(100) NOT NULL,
    cited_paper_id VARCHAR(100) NOT NULL,
    PRIMARY KEY (citing_paper_id, cited_paper_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS related_papers (
    paper_id VARCHAR(100) NOT NULL,
    related_paper_id VARCHAR(100) NOT NULL,
    similarity_score DOUBLE DEFAULT 0.0,
    PRIMARY KEY (paper_id, related_paper_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(100) PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    phone_number VARCHAR(50),
    username VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'RESEARCHER',
    profession VARCHAR(100),
    institution VARCHAR(150),
    department VARCHAR(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS research_projects (
    id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS saved_papers (
    id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) DEFAULT 'user_demo',
    paper_id VARCHAR(100) NOT NULL,
    collection_name VARCHAR(150) DEFAULT 'Favorites',
    project_id VARCHAR(100),
    reading_status VARCHAR(50) DEFAULT 'UNREAD',
    tags VARCHAR(500),
    notes TEXT,
    saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS source_records (
    id VARCHAR(100) PRIMARY KEY,
    paper_id VARCHAR(100) NOT NULL,
    provider_name VARCHAR(50) NOT NULL,
    external_id VARCHAR(255) NOT NULL,
    url VARCHAR(500),
    fetched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ingestion_jobs (
    id VARCHAR(100) PRIMARY KEY,
    query_term VARCHAR(255) NOT NULL,
    provider VARCHAR(100) NOT NULL,
    papers_found INT DEFAULT 0,
    status VARCHAR(50) DEFAULT 'COMPLETED',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS paper_references (
    paper_id VARCHAR(100) NOT NULL,
    referenced_paper_id VARCHAR(100) NOT NULL,
    PRIMARY KEY (paper_id, referenced_paper_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS saved_searches (
    id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL,
    query_text VARCHAR(500) NOT NULL,
    filters_json TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS saved_comparisons (
    id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    paper_ids_json TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS saved_gap_analyses (
    id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL,
    topic_query VARCHAR(255) NOT NULL,
    gaps_data_json LONGTEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS research_alerts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL,
    query VARCHAR(200) NOT NULL,
    frequency VARCHAR(50) NOT NULL DEFAULT 'WEEKLY',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    last_notified_at DATETIME,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS research_teams (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    institution VARCHAR(150),
    created_by VARCHAR(100) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS team_members (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    team_id BIGINT NOT NULL,
    user_id VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    name VARCHAR(150),
    role VARCHAR(50) DEFAULT 'REVIEWER',
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS team_papers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    team_id BIGINT NOT NULL,
    paper_id VARCHAR(100) NOT NULL,
    title VARCHAR(500) NOT NULL,
    authors VARCHAR(500),
    publication_year INT,
    venue VARCHAR(255),
    doi VARCHAR(100),
    status VARCHAR(50) NOT NULL DEFAULT 'TO_READ',
    assigned_to_user_id VARCHAR(100),
    assigned_to_name VARCHAR(100),
    consensus VARCHAR(50) DEFAULT 'PENDING',
    notes TEXT,
    added_by VARCHAR(100) NOT NULL,
    added_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS team_comments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    team_id BIGINT NOT NULL,
    paper_id VARCHAR(100),
    author_user_id VARCHAR(100) NOT NULL,
    author_name VARCHAR(150),
    content TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS literature_reviews (
    id VARCHAR(100) PRIMARY KEY,
    user_id VARCHAR(100) NOT NULL DEFAULT 'user_demo',
    project_id VARCHAR(100),
    title VARCHAR(300) NOT NULL,
    topic_query VARCHAR(255),
    style VARCHAR(50) DEFAULT 'ACADEMIC',
    paper_ids_json TEXT,
    status VARCHAR(50) DEFAULT 'DRAFT',
    full_draft_markdown LONGTEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS literature_review_sections (
    id VARCHAR(100) PRIMARY KEY,
    review_id VARCHAR(100) NOT NULL,
    section_key VARCHAR(100) NOT NULL,
    section_title VARCHAR(255) NOT NULL,
    section_order INT DEFAULT 0,
    content LONGTEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS methodology_extractions (
    id VARCHAR(100) PRIMARY KEY,
    paper_id VARCHAR(100) NOT NULL,
    user_id VARCHAR(100) DEFAULT 'user_demo',
    methodology_type VARCHAR(100),
    research_design VARCHAR(255),
    dataset_used VARCHAR(255),
    sample_size VARCHAR(150),
    data_collection_method VARCHAR(255),
    tools_technologies VARCHAR(255),
    algorithms_used VARCHAR(255),
    evaluation_metrics VARCHAR(255),
    experimental_setup VARCHAR(500),
    research_results TEXT,
    limitations TEXT,
    confidence_scores_json TEXT,
    manual_corrections_json TEXT,
    updated_at DATETIME
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
