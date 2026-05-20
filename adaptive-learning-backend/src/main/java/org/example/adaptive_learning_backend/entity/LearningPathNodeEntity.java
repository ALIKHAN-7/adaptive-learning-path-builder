package org.example.adaptive_learning_backend.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.ToString;
import lombok.EqualsAndHashCode;

@Entity
@Table(name = "learning_path_nodes")
@Data
@ToString(exclude = "learningPath")
@EqualsAndHashCode(exclude = "learningPath")
public class LearningPathNodeEntity {

    @Id
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "learning_path_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private LearningPathEntity learningPath;

    @Column(name = "component_id")
    private String componentId;

    private String type;
    private String label;

    @Column(length = 1000)
    private String description;

    @Column(name = "pos_x")
    private Double posX;

    @Column(name = "pos_y")
    private Double posY;

    @Column(name = "approx_duration_mins")
    private Integer approxDurationMins;

    @Column(name = "max_score")
    private Integer maxScore;

    @Column(name = "passing_score")
    private Integer passingScore;
}
