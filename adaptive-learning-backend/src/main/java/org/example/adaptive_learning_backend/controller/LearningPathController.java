package org.example.adaptive_learning_backend.controller;

import lombok.RequiredArgsConstructor;
import org.example.adaptive_learning_backend.dto.LearningPathRequest;
import org.example.adaptive_learning_backend.entity.LearningPathEntity;
import org.example.adaptive_learning_backend.service.LearningPathService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/learning-paths")
public class LearningPathController {

    private final LearningPathService service;

    @PostMapping
    public ResponseEntity<LearningPathEntity> saveLearningPath(@RequestBody LearningPathRequest request) {
        return ResponseEntity.ok(service.saveLearningPath(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<LearningPathEntity> updateLearningPath(@PathVariable Long id, @RequestBody LearningPathRequest request) {
        return ResponseEntity.ok(service.updateLearningPath(id, request));
    }

    @GetMapping
    public ResponseEntity<List<LearningPathEntity>> getAllLearningPaths() {
        return ResponseEntity.ok(service.getAllLearningPaths());
    }

    @GetMapping("/{id}")
    public ResponseEntity<LearningPathEntity> getLearningPath(@PathVariable Long id) {
        return ResponseEntity.ok(service.getLearningPath(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, String>> deleteLearningPath(@PathVariable Long id) {
        service.deleteLearningPath(id);
        return ResponseEntity.ok(Map.of("message", "Learning Path deleted successfully"));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleIllegalArgumentException(IllegalArgumentException ex) {
        return ResponseEntity.badRequest().body(Map.of("error", ex.getMessage()));
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<Map<String, String>> handleRuntimeException(RuntimeException ex) {
        if ("Learning Path Not Found".equals(ex.getMessage())) {
            return ResponseEntity.status(404).body(Map.of("error", ex.getMessage()));
        }
        return ResponseEntity.status(500).body(Map.of("error", ex.getMessage()));
    }
}