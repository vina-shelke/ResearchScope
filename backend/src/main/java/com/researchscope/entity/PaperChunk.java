package com.researchscope.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.LocalDateTime;

@Entity
@Table(name = "paper_chunks")
public class PaperChunk {

    @Id
    @Column(length = 100)
    private String id;

    @Column(name = "paper_id", nullable = false, length = 100)
    private String paperId;

    @Column(name = "chunk_index", nullable = false)
    private Integer chunkIndex = 0;

    @Column(name = "section_name", nullable = false, length = 120)
    private String sectionName = "Abstract";

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Column(name = "embedding_json", columnDefinition = "LONGTEXT")
    private String embeddingJson;

    @Column(name = "embedding_model", length = 100)
    private String embeddingModel = "local-hybrid-tfidf-128";

    @Column(name = "token_count")
    private Integer tokenCount = 0;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    public PaperChunk() {}

    public PaperChunk(String id, String paperId, Integer chunkIndex, String sectionName, String content, String embeddingJson, String embeddingModel, Integer tokenCount) {
        this.id = id;
        this.paperId = paperId;
        this.chunkIndex = chunkIndex;
        this.sectionName = sectionName;
        this.content = content;
        this.embeddingJson = embeddingJson;
        this.embeddingModel = embeddingModel;
        this.tokenCount = tokenCount;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getPaperId() { return paperId; }
    public void setPaperId(String paperId) { this.paperId = paperId; }

    public Integer getChunkIndex() { return chunkIndex; }
    public void setChunkIndex(Integer chunkIndex) { this.chunkIndex = chunkIndex; }

    public String getSectionName() { return sectionName; }
    public void setSectionName(String sectionName) { this.sectionName = sectionName; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public String getEmbeddingJson() { return embeddingJson; }
    public void setEmbeddingJson(String embeddingJson) { this.embeddingJson = embeddingJson; }

    public String getEmbeddingModel() { return embeddingModel; }
    public void setEmbeddingModel(String embeddingModel) { this.embeddingModel = embeddingModel; }

    public Integer getTokenCount() { return tokenCount; }
    public void setTokenCount(Integer tokenCount) { this.tokenCount = tokenCount; }

    public LocalDateTime getCreatedAt() { return createdAt; }
}
