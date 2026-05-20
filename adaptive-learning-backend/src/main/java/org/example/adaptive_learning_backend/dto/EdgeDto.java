package org.example.adaptive_learning_backend.dto;

import lombok.Data;

@Data
public class EdgeDto {
    private String id;
    private String sourceNodeId;
    private String targetNodeId;
    private String label;
    private Integer priority;
    private Boolean isDefault;
    private ConditionsDto conditions;
}
