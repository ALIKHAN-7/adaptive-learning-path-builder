package org.example.adaptive_learning_backend.dto;

import lombok.Data;

@Data
public class RangeDto {
    private Double min;
    private Double max;
    private Boolean minInclusive;
    private Boolean maxInclusive;
}
