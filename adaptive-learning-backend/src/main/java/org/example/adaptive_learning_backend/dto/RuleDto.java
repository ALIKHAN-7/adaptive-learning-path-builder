package org.example.adaptive_learning_backend.dto;

import lombok.Data;

@Data
public class RuleDto {
    private String id;
    private String sourceType;
    private String sourceNodeId;
    private String metric;
    private String operator;
    private Object value;
    private RangeDto range;
}
