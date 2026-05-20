package org.example.adaptive_learning_backend.repository;

import org.example.adaptive_learning_backend.entity.LearningPathEntity;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LearningPathRepository
        extends JpaRepository<
        LearningPathEntity,
        Long
        > {
}