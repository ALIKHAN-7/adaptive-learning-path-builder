package org.example.adaptive_learning_backend.dto;

import lombok.Data;

@Data
public class NodeDto {
    private String id;
    private String componentId;
    private String type;
    private String label;
    private String description;
    private PositionDto position;
    private NodeConfigDto config;
}
