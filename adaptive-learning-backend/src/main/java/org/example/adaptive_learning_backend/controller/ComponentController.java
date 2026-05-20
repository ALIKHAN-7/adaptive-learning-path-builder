package org.example.adaptive_learning_backend.controller;

import org.example.adaptive_learning_backend.dto.AvailableContentDto;
import org.example.adaptive_learning_backend.dto.AvailableContentResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class ComponentController {

    @GetMapping("/api/components")
    public AvailableContentResponse getComponents() {

        AvailableContentDto assessment =
                new AvailableContentDto();

        assessment.setId("cmp-assess-math-1");

        assessment.setTitle(
                "Math Module 1 Assessment"
        );

        assessment.setShortDescription(
                "Baseline math diagnostic used to route learners."
        );

        assessment.setType("assessment");

        assessment.setApproximateDurationMinutes(35);

        AvailableContentResponse response =
                new AvailableContentResponse();

        response.setItems(List.of(assessment));

        response.setTotalCount(1);

        return response;

    }

}