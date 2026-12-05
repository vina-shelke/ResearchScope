package com.researchscope.repository;

import com.researchscope.entity.PaperChunk;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaperChunkRepository extends JpaRepository<PaperChunk, String> {

    List<PaperChunk> findByPaperIdOrderByChunkIndexAsc(String paperId);

    List<PaperChunk> findByPaperIdInOrderByChunkIndexAsc(List<String> paperIds);

    void deleteByPaperId(String paperId);

    long countByPaperId(String paperId);
}
