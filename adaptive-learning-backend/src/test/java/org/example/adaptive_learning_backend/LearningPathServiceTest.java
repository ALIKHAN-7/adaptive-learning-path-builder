package org.example.adaptive_learning_backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.example.adaptive_learning_backend.dto.EdgeDto;
import org.example.adaptive_learning_backend.dto.LearningPathRequest;
import org.example.adaptive_learning_backend.dto.NodeDto;
import org.example.adaptive_learning_backend.repository.LearningPathRepository;
import org.example.adaptive_learning_backend.service.LearningPathService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class LearningPathServiceTest {

    private LearningPathRepository repository;
    private ObjectMapper objectMapper;
    private LearningPathService service;

    @BeforeEach
    public void setUp() {
        repository = Mockito.mock(LearningPathRepository.class);
        objectMapper = new ObjectMapper();
        service = new LearningPathService(repository, objectMapper);
    }

    private NodeDto createNode(String id, String type, String label) {
        NodeDto node = new NodeDto();
        node.setId(id);
        node.setType(type);
        node.setLabel(label);
        return node;
    }

    private EdgeDto createEdge(String id, String source, String target) {
        EdgeDto edge = new EdgeDto();
        edge.setId(id);
        edge.setSourceNodeId(source);
        edge.setTargetNodeId(target);
        return edge;
    }

    @Test
    public void testValidGraph() {
        LearningPathRequest request = new LearningPathRequest();
        request.setName("Test Path");

        List<NodeDto> nodes = new ArrayList<>();
        nodes.add(createNode("start-node", "start", "Start Node"));
        nodes.add(createNode("node-1", "assessment", "Math Module 1"));
        nodes.add(createNode("node-2", "assessment", "Math Module 2"));

        List<EdgeDto> edges = new ArrayList<>();
        edges.add(createEdge("edge-1", "start-node", "node-1"));
        edges.add(createEdge("edge-2", "node-1", "node-2"));

        request.setNodes(nodes);
        request.setEdges(edges);

        assertDoesNotThrow(() -> service.validateGraph(request));
    }

    @Test
    public void testNoStartNode() {
        LearningPathRequest request = new LearningPathRequest();
        request.setName("Test Path");

        List<NodeDto> nodes = new ArrayList<>();
        nodes.add(createNode("node-1", "assessment", "Math Module 1"));

        request.setNodes(nodes);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> service.validateGraph(request));
        assertTrue(ex.getMessage().contains("exactly one start node"));
    }

    @Test
    public void testMultipleStartNodes() {
        LearningPathRequest request = new LearningPathRequest();
        request.setName("Test Path");

        List<NodeDto> nodes = new ArrayList<>();
        nodes.add(createNode("start-1", "start", "Start 1"));
        nodes.add(createNode("start-2", "start", "Start 2"));

        request.setNodes(nodes);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> service.validateGraph(request));
        assertTrue(ex.getMessage().contains("exactly one start node"));
    }

    @Test
    public void testUnreachableNode() {
        LearningPathRequest request = new LearningPathRequest();
        request.setName("Test Path");

        List<NodeDto> nodes = new ArrayList<>();
        nodes.add(createNode("start-node", "start", "Start"));
        nodes.add(createNode("node-1", "assessment", "Node 1"));
        nodes.add(createNode("node-2", "assessment", "Node 2"));

        List<EdgeDto> edges = new ArrayList<>();
        edges.add(createEdge("edge-1", "start-node", "node-1"));

        request.setNodes(nodes);
        request.setEdges(edges);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> service.validateGraph(request));
        assertTrue(ex.getMessage().contains("is unreachable"));
    }

    @Test
    public void testCycleDetected() {
        LearningPathRequest request = new LearningPathRequest();
        request.setName("Test Path");

        List<NodeDto> nodes = new ArrayList<>();
        nodes.add(createNode("start-node", "start", "Start"));
        nodes.add(createNode("node-1", "assessment", "Node 1"));
        nodes.add(createNode("node-2", "assessment", "Node 2"));

        List<EdgeDto> edges = new ArrayList<>();
        edges.add(createEdge("edge-1", "start-node", "node-1"));
        edges.add(createEdge("edge-2", "node-1", "node-2"));
        edges.add(createEdge("edge-3", "node-2", "node-1"));

        request.setNodes(nodes);
        request.setEdges(edges);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class, () -> service.validateGraph(request));
        assertTrue(ex.getMessage().contains("Graph contains cycles"));
    }
}
