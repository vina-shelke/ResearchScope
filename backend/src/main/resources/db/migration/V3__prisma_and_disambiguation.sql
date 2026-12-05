-- V3: PRISMA Systematic Review Screening, Venue/ORCID Disambiguation, and Scheduled Alert Tracking

DROP PROCEDURE IF EXISTS rs_v3_upgrade;
DELIMITER $$
CREATE PROCEDURE rs_v3_upgrade()
BEGIN
    -- PRISMA screening fields on saved_papers
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'saved_papers' AND COLUMN_NAME = 'screening_status'
    ) THEN
        ALTER TABLE saved_papers ADD COLUMN screening_status VARCHAR(30) DEFAULT 'UNSCREENED';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'saved_papers' AND COLUMN_NAME = 'exclusion_reason'
    ) THEN
        ALTER TABLE saved_papers ADD COLUMN exclusion_reason VARCHAR(255) NULL;
    END IF;

    -- Venue ISSN & normalized venue disambiguation on papers
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'papers' AND COLUMN_NAME = 'issn'
    ) THEN
        ALTER TABLE papers ADD COLUMN issn VARCHAR(50) NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'papers' AND COLUMN_NAME = 'normalized_venue'
    ) THEN
        ALTER TABLE papers ADD COLUMN normalized_venue VARCHAR(255) NULL;
    END IF;

    -- Alert scheduled match tracking on research_alerts
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'research_alerts' AND COLUMN_NAME = 'last_checked_count'
    ) THEN
        ALTER TABLE research_alerts ADD COLUMN last_checked_count INT DEFAULT 0;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'research_alerts' AND COLUMN_NAME = 'last_matched_papers_json'
    ) THEN
        ALTER TABLE research_alerts ADD COLUMN last_matched_papers_json TEXT NULL;
    END IF;

    -- Disambiguation lookup indexes
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'authors' AND INDEX_NAME = 'idx_authors_orcid'
    ) THEN
        CREATE INDEX idx_authors_orcid ON authors(orcid);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'papers' AND INDEX_NAME = 'idx_papers_issn'
    ) THEN
        CREATE INDEX idx_papers_issn ON papers(issn);
    END IF;
END$$
DELIMITER ;

CALL rs_v3_upgrade();
DROP PROCEDURE IF EXISTS rs_v3_upgrade;
