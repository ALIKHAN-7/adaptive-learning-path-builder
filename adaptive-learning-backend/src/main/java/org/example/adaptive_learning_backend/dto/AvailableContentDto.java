package org.example.adaptive_learning_backend.dto;

import lombok.Data;

@Data
public class AvailableContentDto {

    private String id;

    private String title;

    private String shortDescription;

    private String type;

    private Integer approximateDurationMinutes;

}
