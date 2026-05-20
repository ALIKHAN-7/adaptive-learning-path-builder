import { Injectable, signal, computed } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanvasNode } from '../models/canvas-node.model';
import { CanvasEdge } from '../models/canvas-edge.model';

interface CanvasState {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

@Injectable({
  providedIn: 'root'
})
export class BuilderStateService {
  // Path metadata signals
  id = signal<string>('lp-sat-adaptive-001');
  name = signal<string>('SAT Adaptive Path');
  description = signal<string>('Routes learners based on math and reading performance.');
  status = signal<'draft' | 'published'>('draft');
  version = signal<number>(1);

  // Canvas state
  canvasState = signal<CanvasState>({
    zoom: 0.7,
    offsetX: 0,
    offsetY: 0
  });

  // Node and edge data with mockup defaults matching the demo path
  nodes = signal<CanvasNode[]>([
    {
      id: 'start-node',
      componentId: 'start',
      type: 'start',
      label: 'Start Assessment',
      position: { x: 380, y: 40 }
    }
  ]);

  edges = signal<CanvasEdge[]>([]);

  // Selection state
  selectedNodeId = signal<string | null>(null);
  selectedEdgeId = signal<string | null>(null);

  // Computed selections to prevent stale references when values update
  selectedNode = computed(() => {
    const id = this.selectedNodeId();
    const found = id ? this.nodes().find(n => n.id === id) || null : null;
    console.debug('[BuilderStateService] computed selectedNode:', found);
    return found;
  });

  selectedEdge = computed(() => {
    const id = this.selectedEdgeId();
    const found = id ? this.edges().find(e => e.id === id) || null : null;
    console.debug('[BuilderStateService] computed selectedEdge:', found);
    return found;
  });

  // Expose selection as observables
  selectedNode$ = toObservable(this.selectedNode);
  selectedEdge$ = toObservable(this.selectedEdge);

  // Missing updateEdgeCondition helper
  updateEdgeCondition(edgeId: string, condition: any) {
    console.log('[BuilderStateService] updateEdgeCondition:', edgeId, condition);
    this.updateEdge(edgeId, {
      conditions: {
        operator: 'AND',
        rules: [
          {
            id: crypto.randomUUID(),
            sourceType: 'assessment',
            sourceNodeId: condition.sourceNodeId || '',
            metric: condition.metric || 'score',
            operator: condition.operator || 'lt',
            value: condition.value || 0
          }
        ]
      }
    });
  }

  // Computed node count for validation
  nodeCount = computed(() => this.nodes().length);

  // Node CRUD Operations
  addNode(node: CanvasNode): void {
    const uniqueNode = { 
      ...node, 
      id: node.id || crypto.randomUUID(),
      label: node.label || (node.type === 'start' ? 'Start Assessment' : (node.type === 'end' ? 'End Node' : 'New Section'))
    };
    // Guard against duplicate IDs
    if (this.nodes().some(n => n.id === uniqueNode.id)) {
      console.warn('[BuilderStateService] Node ID already exists:', uniqueNode.id);
      uniqueNode.id = crypto.randomUUID();
    }
    console.log('[BuilderStateService] addNode:', uniqueNode);
    this.nodes.update(nodes => [...nodes, uniqueNode]);
  }

  removeNode(nodeId: string): void {
    const node = this.getNode(nodeId);
    if (!node) return;

    // 1. Ensure Start Node cannot be deleted accidentally
    if (node.type === 'start') {
      console.warn('[BuilderStateService] Cannot delete the start node.');
      alert('The Start node is required and cannot be deleted.');
      return;
    }

    console.log('[BuilderStateService] removeNode:', nodeId);
    this.nodes.update(nodes => nodes.filter(n => n.id !== nodeId));
    // Also remove edges connected to this node
    this.removeEdgesConnectedToNode(nodeId);
    if (this.selectedNodeId() === nodeId) {
      this.selectedNodeId.set(null);
    }
  }

  updateNode(nodeId: string, updates: Partial<CanvasNode>): void {
    console.log('[BuilderStateService] updateNode:', nodeId, updates);
    this.nodes.update(nodes =>
      nodes.map(node =>
        node.id === nodeId ? { ...node, ...updates } : node
      )
    );
  }

  getNode(nodeId: string): CanvasNode | undefined {
    return this.nodes().find(n => n.id === nodeId);
  }

  // Position update
  updateNodePosition(nodeId: string, x: number, y: number): void {
    this.updateNode(nodeId, { position: { x, y } });
  }

  // Edge CRUD Operations
  addEdge(edge: CanvasEdge): void {
    const uniqueEdge = { ...edge, id: edge.id || crypto.randomUUID() };
    // Guard against duplicate edge IDs
    if (this.edges().some(e => e.id === uniqueEdge.id)) {
      console.warn('[BuilderStateService] Edge ID already exists:', uniqueEdge.id);
      uniqueEdge.id = crypto.randomUUID();
    }
    console.log('[BuilderStateService] addEdge:', uniqueEdge);
    this.edges.update(edges => [...edges, uniqueEdge]);
  }

  removeEdge(edgeId: string): void {
    console.log('[BuilderStateService] removeEdge:', edgeId);
    this.edges.update(edges => edges.filter(e => e.id !== edgeId));
    if (this.selectedEdgeId() === edgeId) {
      this.selectedEdgeId.set(null);
    }
  }

  updateEdge(edgeId: string, updates: Partial<CanvasEdge>): void {
    console.log('[BuilderStateService] updateEdge:', edgeId, updates);
    this.edges.update(edges =>
      edges.map(edge =>
        edge.id === edgeId ? { ...edge, ...updates } : edge
      )
    );
  }

  getEdge(edgeId: string): CanvasEdge | undefined {
    return this.edges().find(e => e.id === edgeId);
  }

  getEdgesForNode(nodeId: string): CanvasEdge[] {
    return this.edges().filter(
      e => e.sourceNodeId === nodeId || e.targetNodeId === nodeId
    );
  }

  private removeEdgesConnectedToNode(nodeId: string): void {
    this.edges.update(edges =>
      edges.filter(
        e => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId
      )
    );
  }

  // Selection Management
  selectNode(node: CanvasNode): void {
    console.log('[BuilderStateService] selectNode ID:', node.id);
    this.selectedNodeId.set(node.id);
    this.selectedEdgeId.set(null);
  }

  selectEdge(edge: CanvasEdge): void {
    console.log('[BuilderStateService] selectEdge ID:', edge.id);
    this.selectedEdgeId.set(edge.id);
    this.selectedNodeId.set(null);
  }

  clearSelection(): void {
    console.log('[BuilderStateService] clearSelection');
    this.selectedNodeId.set(null);
    this.selectedEdgeId.set(null);
  }

  // Canvas State Management
  setCanvasState(state: Partial<CanvasState>): void {
    this.canvasState.update(current => ({
      ...current,
      ...state
    }));
  }

  zoomCanvas(zoomLevel: number): void {
    this.setCanvasState({ zoom: Math.max(0.1, Math.min(4, zoomLevel)) });
  }

  panCanvas(offsetX: number, offsetY: number): void {
    this.setCanvasState({ offsetX, offsetY });
  }

  // Data Load/Save
  setNodes(nodes: CanvasNode[]): void {
    const mappedNodes = (nodes || []).map(node => ({
      ...node,
      label: node.label || (node.type === 'start' ? 'Start Assessment' : (node.type === 'end' ? 'End Node' : 'New Section'))
    }));
    this.nodes.set(mappedNodes);
  }

  setEdges(edges: CanvasEdge[]): void {
    this.edges.set(edges);
  }

  // Batch operations
  loadLearningPath(data: {
    id?: string;
    name: string;
    description?: string;
    status?: 'draft' | 'published';
    version?: number;
    nodes: CanvasNode[];
    edges: CanvasEdge[];
    canvas?: CanvasState;
  }): void {
    console.log('[BuilderStateService] loadLearningPath:', data);
    if (data.id) this.id.set(data.id);
    if (data.name) this.name.set(data.name);
    if (data.description) this.description.set(data.description);
    if (data.status) this.status.set(data.status as any);
    if (data.version) this.version.set(data.version);
    
    const mappedNodes = (data.nodes || []).map(node => ({
      ...node,
      label: node.label || (node.type === 'start' ? 'Start Assessment' : (node.type === 'end' ? 'End Node' : 'New Section'))
    }));
    
    this.nodes.set(mappedNodes);
    this.edges.set(data.edges || []);
    if (data.canvas) {
      this.canvasState.set(data.canvas);
    }
    this.clearSelection();
  }

  loadDefaultMockup(): void {
    const defaultNodes: CanvasNode[] = [
      {
        id: 'start-node',
        componentId: 'start',
        type: 'start',
        label: 'Start Assessment',
        position: { x: 380, y: 40 }
      },
      {
        id: 'math-m1',
        componentId: 'section-1',
        type: 'assessment',
        label: 'Math Module 1',
        description: '22 questions • 35 minutes',
        position: { x: 360, y: 150 },
        config: {
          approximateDurationMinutes: 35,
          questionsCount: 22,
          difficulty: 'medium',
          assessment: {
            maxScore: 100,
            passingScore: 50
          }
        }
      },
      {
        id: 'math-m2-group',
        componentId: 'group-1',
        type: 'group',
        label: 'Math Module 2',
        description: 'Adaptive based on Module 1 performance',
        position: { x: 340, y: 280 }
      },
      {
        id: 'math-m2-easy',
        componentId: 'section-2',
        type: 'assessment',
        label: 'Math Module 2 - Easy',
        description: '22 questions • 35 minutes',
        position: { x: 190, y: 420 },
        config: {
          approximateDurationMinutes: 35,
          questionsCount: 22,
          difficulty: 'easy',
          assessment: {
            maxScore: 100,
            passingScore: 50
          }
        }
      },
      {
        id: 'math-m2-adv',
        componentId: 'section-3',
        type: 'assessment',
        label: 'Math Module 2 - Advanced',
        description: '22 questions • 35 minutes',
        position: { x: 490, y: 420 },
        config: {
          approximateDurationMinutes: 35,
          questionsCount: 22,
          difficulty: 'hard',
          assessment: {
            maxScore: 100,
            passingScore: 50
          }
        }
      },
      {
        id: 'reading-m1',
        componentId: 'section-4',
        type: 'assessment',
        label: 'Reading & Comp Module 1',
        description: '27 questions • 32 minutes',
        position: { x: 340, y: 560 },
        config: {
          approximateDurationMinutes: 32,
          questionsCount: 27,
          difficulty: 'medium',
          assessment: {
            maxScore: 100,
            passingScore: 50
          }
        }
      },
      {
        id: 'reading-m2-group',
        componentId: 'group-2',
        type: 'group',
        label: 'Reading & Comp Module 2',
        description: 'Adaptive based on Module 1 performance',
        position: { x: 320, y: 690 }
      },
      {
        id: 'rc-m2-easy',
        componentId: 'section-5',
        type: 'assessment',
        label: 'R&C Module 2 - Easy',
        description: '27 questions • 32 minutes',
        position: { x: 190, y: 830 },
        config: {
          approximateDurationMinutes: 32,
          questionsCount: 27,
          difficulty: 'easy',
          assessment: {
            maxScore: 100,
            passingScore: 50
          }
        }
      },
      {
        id: 'rc-m2-adv',
        componentId: 'section-6',
        type: 'assessment',
        label: 'R&C Module 2 - Advanced',
        description: '27 questions • 32 minutes',
        position: { x: 490, y: 830 },
        config: {
          approximateDurationMinutes: 32,
          questionsCount: 27,
          difficulty: 'hard',
          assessment: {
            maxScore: 100,
            passingScore: 50
          }
        }
      },
      {
        id: 'complete-assessment',
        componentId: 'end',
        type: 'end',
        label: 'Complete Assessment',
        position: { x: 340, y: 970 }
      }
    ];

    const defaultEdges: CanvasEdge[] = [
      {
        id: 'edge-1',
        sourceNodeId: 'start-node',
        targetNodeId: 'math-m1',
        conditions: { operator: 'AND', rules: [] }
      },
      {
        id: 'edge-2',
        sourceNodeId: 'math-m1',
        targetNodeId: 'math-m2-group',
        conditions: { operator: 'AND', rules: [] }
      },
      {
        id: 'edge-3',
        sourceNodeId: 'math-m2-group',
        targetNodeId: 'math-m2-easy',
        conditions: {
          operator: 'AND',
          rules: [
            {
              id: 'rule-1',
              sourceType: 'assessment',
              sourceNodeId: 'math-m1',
              metric: 'score',
              operator: 'lt',
              value: 50
            }
          ]
        }
      },
      {
        id: 'edge-4',
        sourceNodeId: 'math-m2-group',
        targetNodeId: 'math-m2-adv',
        conditions: {
          operator: 'AND',
          rules: [
            {
              id: 'rule-2',
              sourceType: 'assessment',
              sourceNodeId: 'math-m1',
              metric: 'score',
              operator: 'gte',
              value: 50
            }
          ]
        }
      },
      {
        id: 'edge-5',
        sourceNodeId: 'math-m2-easy',
        targetNodeId: 'reading-m1',
        conditions: { operator: 'AND', rules: [] }
      },
      {
        id: 'edge-6',
        sourceNodeId: 'math-m2-adv',
        targetNodeId: 'reading-m1',
        conditions: { operator: 'AND', rules: [] }
      },
      {
        id: 'edge-7',
        sourceNodeId: 'reading-m1',
        targetNodeId: 'reading-m2-group',
        conditions: { operator: 'AND', rules: [] }
      },
      {
        id: 'edge-8',
        sourceNodeId: 'reading-m2-group',
        targetNodeId: 'rc-m2-easy',
        conditions: {
          operator: 'AND',
          rules: [
            {
              id: 'rule-3',
              sourceType: 'assessment',
              sourceNodeId: 'reading-m1',
              metric: 'score',
              operator: 'lt',
              value: 50
            }
          ]
        }
      },
      {
        id: 'edge-9',
        sourceNodeId: 'reading-m2-group',
        targetNodeId: 'rc-m2-adv',
        conditions: {
          operator: 'AND',
          rules: [
            {
              id: 'rule-4',
              sourceType: 'assessment',
              sourceNodeId: 'reading-m1',
              metric: 'score',
              operator: 'gte',
              value: 50
            }
          ]
        }
      },
      {
        id: 'edge-10',
        sourceNodeId: 'rc-m2-easy',
        targetNodeId: 'complete-assessment',
        conditions: { operator: 'AND', rules: [] }
      },
      {
        id: 'edge-11',
        sourceNodeId: 'rc-m2-adv',
        targetNodeId: 'complete-assessment',
        conditions: { operator: 'AND', rules: [] }
      }
    ];

    this.id.set('lp-sat-adaptive-001');
    this.name.set('SAT Adaptive Path');
    this.description.set('Routes learners based on math and reading performance.');
    this.status.set('draft');
    this.version.set(1);
    this.nodes.set(defaultNodes);
    this.edges.set(defaultEdges);
    this.canvasState.set({ zoom: 0.7, offsetX: 0, offsetY: 0 });
    this.clearSelection();
  }

  // Export current state
  exportState() {
    return {
      id: this.id(),
      name: this.name(),
      description: this.description(),
      status: this.status(),
      version: this.version(),
      nodes: this.nodes(),
      edges: this.edges(),
      canvas: this.canvasState()
    };
  }

  // Reset all state
  reset(): void {
    console.log('[BuilderStateService] reset');
    this.id.set('lp-sat-adaptive-001');
    this.name.set('SAT Adaptive Path');
    this.description.set('Routes learners based on math and reading performance.');
    this.status.set('draft');
    this.version.set(1);
    this.nodes.set([]);
    this.edges.set([]);
    this.selectedNodeId.set(null);
    this.selectedEdgeId.set(null);
    this.canvasState.set({ zoom: 1, offsetX: 0, offsetY: 0 });
  }
}
