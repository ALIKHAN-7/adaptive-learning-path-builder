import { CanvasNode } from './canvas-node.model';
import { CanvasEdge } from './canvas-edge.model';

export interface LearningPath {
  id?: string;
  name: string;
  description?: string;
  status: 'draft' | 'published';
  version: number;
  canvas?: {
    zoom: number;
    offsetX: number;
    offsetY: number;
  };
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}
