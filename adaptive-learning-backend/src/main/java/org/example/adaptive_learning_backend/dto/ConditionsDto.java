package org.example.adaptive_learning_backend.dto;

import lombok.Data;
import java.util.List;

@Data
public class ConditionsDto {
    private String operator;
    private List<RuleDto> rules;
}
