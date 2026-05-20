package org.example.adaptive_learning_backend.dto;


import lombok.Data;

import java.util.List;

@Data
public class AvailableContentResponse {

    private List<AvailableContentDto> items;

    private Integer totalCount;

}
