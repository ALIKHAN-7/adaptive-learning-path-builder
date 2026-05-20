package org.example.adaptive_learning_backend.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.ToString;
import lombok.EqualsAndHashCode;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "learning_path_edges")
@Data
@ToString(exclude = {"learningPath", "rules"})
@EqualsAndHashCode(exclude = {"learningPath", "rules"})
public class LearningPathEdgeEntity {

    @Id
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "learning_path_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private LearningPathEntity learningPath;

    @Column(name = "source_node_id", nullable = false)
    private String sourceNodeId;

    @Column(name = "target_node_id", nullable = false)
    private String targetNodeId;

    private String operator;

    @OneToMany(mappedBy = "edge", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<EdgeRuleEntity> rules = new ArrayList<>();
}
