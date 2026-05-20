package org.example.adaptive_learning_backend.dto;

import lombok.Data;

@Data
public class NodeConfigDto {
    private Integer approximateDurationMinutes;
    private Integer questionsCount;
    private String difficulty;
    private AssessmentConfigDto assessment;
}
