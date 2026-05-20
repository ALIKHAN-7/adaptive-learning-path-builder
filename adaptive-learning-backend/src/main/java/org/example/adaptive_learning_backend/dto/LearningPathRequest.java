package org.example.adaptive_learning_backend.dto;

import lombok.Data;
import java.util.List;

@Data
public class LearningPathRequest {
    private String id;
    private String name;
    private String description;
    private String status;
    private Integer version;
    private CanvasDto canvas;
    private List<NodeDto> nodes;
    private List<EdgeDto> edges;
}