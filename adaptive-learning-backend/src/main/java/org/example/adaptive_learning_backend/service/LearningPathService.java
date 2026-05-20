package org.example.adaptive_learning_backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.example.adaptive_learning_backend.dto.*;
import org.example.adaptive_learning_backend.entity.*;
import org.example.adaptive_learning_backend.repository.LearningPathRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class LearningPathService {

    private final LearningPathRepository repository;
    private final ObjectMapper objectMapper;

    @Transactional
    public LearningPathEntity saveLearningPath(LearningPathRequest request) {
        validateGraph(request);

        List<LearningPathEntity> existing = repository.findAll();
        if (!existing.isEmpty()) {
            return updateLearningPath(existing.get(0).getId(), request);
        }

        try {
            LearningPathEntity entity = new LearningPathEntity();
            entity.setName(request.getName());

            // Clear existing and map new
            mapDtoToEntity(request, entity);

            String json = objectMapper.writeValueAsString(request);
            entity.setJsonData(json);

            return repository.save(entity);
        } catch (Exception e) {
            throw new RuntimeException("Error saving learning path", e);
        }
    }

    @Transactional
    public LearningPathEntity updateLearningPath(Long id, LearningPathRequest request) {
        validateGraph(request);

        LearningPathEntity entity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Learning Path Not Found"));

        try {
            entity.setName(request.getName());

            // Clear old relationships so orphan removal cleans them up
            entity.getNodes().clear();
            entity.getEdges().clear();
            repository.saveAndFlush(entity);

            // Populate new relationships
            mapDtoToEntity(request, entity);

            String json = objectMapper.writeValueAsString(request);
            entity.setJsonData(json);

            return repository.save(entity);
        } catch (Exception e) {
            throw new RuntimeException("Error updating learning path", e);
        }
    }

    public List<LearningPathEntity> getAllLearningPaths() {
        return repository.findAll();
    }

    public LearningPathEntity getLearningPath(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Learning Path Not Found"));
    }

    @Transactional
    public void deleteLearningPath(Long id) {
        LearningPathEntity entity = repository.findById(id)
                .orElseThrow(() -> new RuntimeException("Learning Path Not Found"));
        repository.delete(entity);
    }

    private void mapDtoToEntity(LearningPathRequest request, LearningPathEntity entity) {
        if (request.getNodes() != null) {
            for (NodeDto nodeDto : request.getNodes()) {
                LearningPathNodeEntity nodeEntity = new LearningPathNodeEntity();
                nodeEntity.setId(nodeDto.getId());
                nodeEntity.setLearningPath(entity);
                nodeEntity.setComponentId(nodeDto.getComponentId());
                nodeEntity.setType(nodeDto.getType());
                nodeEntity.setLabel(nodeDto.getLabel());
                nodeEntity.setDescription(nodeDto.getDescription());

                if (nodeDto.getPosition() != null) {
                    nodeEntity.setPosX(nodeDto.getPosition().getX());
                    nodeEntity.setPosY(nodeDto.getPosition().getY());
                }

                if (nodeDto.getConfig() != null) {
                    nodeEntity.setApproxDurationMins(nodeDto.getConfig().getApproximateDurationMinutes());
                    if (nodeDto.getConfig().getAssessment() != null) {
                        nodeEntity.setMaxScore(nodeDto.getConfig().getAssessment().getMaxScore());
                        nodeEntity.setPassingScore(nodeDto.getConfig().getAssessment().getPassingScore());
                    }
                }

                entity.getNodes().add(nodeEntity);
            }
        }

        if (request.getEdges() != null) {
            for (EdgeDto edgeDto : request.getEdges()) {
                LearningPathEdgeEntity edgeEntity = new LearningPathEdgeEntity();
                edgeEntity.setId(edgeDto.getId());
                edgeEntity.setLearningPath(entity);
                edgeEntity.setSourceNodeId(edgeDto.getSourceNodeId());
                edgeEntity.setTargetNodeId(edgeDto.getTargetNodeId());

                if (edgeDto.getConditions() != null) {
                    edgeEntity.setOperator(edgeDto.getConditions().getOperator());
                    if (edgeDto.getConditions().getRules() != null) {
                        for (RuleDto ruleDto : edgeDto.getConditions().getRules()) {
                            EdgeRuleEntity ruleEntity = new EdgeRuleEntity();
                            ruleEntity.setId(ruleDto.getId());
                            ruleEntity.setEdge(edgeEntity);
                            ruleEntity.setSourceType(ruleDto.getSourceType());
                            ruleEntity.setSourceNodeId(ruleDto.getSourceNodeId());
                            ruleEntity.setMetric(ruleDto.getMetric());
                            ruleEntity.setOperator(ruleDto.getOperator());
                            ruleEntity.setValue(ruleDto.getValue() != null ? ruleDto.getValue().toString() : null);

                            edgeEntity.getRules().add(ruleEntity);
                        }
                    }
                }

                entity.getEdges().add(edgeEntity);
            }
        }
    }

    public void validateGraph(LearningPathRequest request) {
        List<NodeDto> nodes = request.getNodes();
        List<EdgeDto> edges = request.getEdges();

        if (nodes == null) {
            nodes = Collections.emptyList();
        }
        if (edges == null) {
            edges = Collections.emptyList();
        }

        // 1. Start Node Validation: Exactly one start node
        long startNodeCount = nodes.stream()
                .filter(n -> "start".equalsIgnoreCase(n.getType()))
                .count();
        if (startNodeCount != 1) {
            throw new IllegalArgumentException("Graph must contain exactly one start node. Found: " + startNodeCount);
        }

        String startNodeId = nodes.stream()
                .filter(n -> "start".equalsIgnoreCase(n.getType()))
                .map(NodeDto::getId)
                .findFirst()
                .orElse(null);

        // 2. Connectivity check: Every node (except start node) must have at least one incoming edge
        Set<String> targetNodeIds = edges.stream()
                .map(EdgeDto::getTargetNodeId)
                .collect(Collectors.toSet());

        for (NodeDto node : nodes) {
            if (!node.getId().equals(startNodeId)) {
                if (!targetNodeIds.contains(node.getId())) {
                    throw new IllegalArgumentException("Node '" + node.getLabel() + "' (" + node.getId() + ") is unreachable. It must have at least one incoming connection.");
                }
            }
        }

        // 3. Cycle Detection (DAG Validation) using DFS
        Map<String, List<String>> adjList = new HashMap<>();
        for (NodeDto node : nodes) {
            adjList.put(node.getId(), new ArrayList<>());
        }
        for (EdgeDto edge : edges) {
            if (!adjList.containsKey(edge.getSourceNodeId())) {
                throw new IllegalArgumentException("Edge connects from non-existent node: " + edge.getSourceNodeId());
            }
            if (!adjList.containsKey(edge.getTargetNodeId())) {
                throw new IllegalArgumentException("Edge connects to non-existent node: " + edge.getTargetNodeId());
            }
            adjList.get(edge.getSourceNodeId()).add(edge.getTargetNodeId());
        }

        Set<String> visiting = new HashSet<>();
        Set<String> visited = new HashSet<>();

        for (NodeDto node : nodes) {
            if (!visited.contains(node.getId())) {
                if (hasCycle(node.getId(), adjList, visiting, visited)) {
                    throw new IllegalArgumentException("Graph contains cycles. Loops are not permitted in adaptive learning paths.");
                }
            }
        }
    }

    private boolean hasCycle(String nodeId, Map<String, List<String>> adjList, Set<String> visiting, Set<String> visited) {
        visiting.add(nodeId);
        List<String> neighbors = adjList.getOrDefault(nodeId, Collections.emptyList());
        for (String neighbor : neighbors) {
            if (visiting.contains(neighbor)) {
                return true;
            }
            if (!visited.contains(neighbor)) {
                if (hasCycle(neighbor, adjList, visiting, visited)) {
                    return true;
                }
            }
        }
        visiting.remove(nodeId);
        visited.add(nodeId);
        return false;
    }
}