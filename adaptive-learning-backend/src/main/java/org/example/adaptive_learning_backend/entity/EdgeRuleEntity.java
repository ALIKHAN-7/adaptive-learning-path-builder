package org.example.adaptive_learning_backend.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.ToString;
import lombok.EqualsAndHashCode;

@Entity
@Table(name = "edge_rules")
@Data
@ToString(exclude = "edge")
@EqualsAndHashCode(exclude = "edge")
public class EdgeRuleEntity {

    @Id
    private String id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "edge_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private LearningPathEdgeEntity edge;

    @Column(name = "source_type")
    private String sourceType;

    @Column(name = "source_node_id")
    private String sourceNodeId;

    private String metric;
    private String operator;
    private String value;
}
