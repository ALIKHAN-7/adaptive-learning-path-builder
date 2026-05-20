import {
  Component,
  HostListener,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CanvasEdge } from '../../models/canvas-edge.model';
import { BuilderStateService } from '../../services/builder-state.service';
import { CanvasNode } from '../../models/canvas-node.model';

@Component({
  selector: 'app-canvas',
  templateUrl: './canvas.component.html',
  styleUrls: ['./canvas.component.css'],
  standalone: false
})
export class CanvasComponent {
  private builderState = inject(BuilderStateService);

  // Expose signals from state service
  nodes = this.builderState.nodes;
  edges = this.builderState.edges;
  selectedNode = this.builderState.selectedNode;
  selectedEdge = this.builderState.selectedEdge;
  canvasState = this.builderState.canvasState;

  // Local drag state
  draggingNode = signal<CanvasNode | null>(null);
  dragOffsetX = signal(0);
  dragOffsetY = signal(0);

  // Connection state (for future edge drawing)
  connectingNodeId = signal<string | null>(null);
  connectionPreviewEnd = signal<{ x: number; y: number } | null>(null);

  // Canvas interaction
  isDragging = signal(false);
  editingNodeId = signal<string | null>(null);

  /**
   * Handle drag over canvas - allow drop
   */
  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.dataTransfer!.dropEffect = 'copy';
  }

  /**
   * Handle drop from left sidebar - create new node
   */
  onDrop(event: DragEvent): void {
    event.preventDefault();

    const rawData = event.dataTransfer?.getData('application/json');
    if (!rawData) {
      return;
    }

    try {
      const data = JSON.parse(rawData);

      // Calculate position relative to canvas element
      const canvas = event.target as HTMLElement;
      const rect = canvas.getBoundingClientRect();
      const zoom = this.canvasState().zoom;
      const x = (event.clientX - rect.left) / zoom;
      const y = (event.clientY - rect.top) / zoom;

      const newNode: CanvasNode = {
        id: crypto.randomUUID(),
        componentId: data.id,
        label: data.title,
        type: data.type,
        description: data.shortDescription,
        position: {
          x: Math.max(0, x - 125), // Center node horizontally (250 width)
          y: Math.max(0, y - 34)   // Center node vertically (68 height)
        },
        config: {
          approximateDurationMinutes: data.approximateDurationMinutes,
          assessment: data.metadata?.assessment
        }
      };

      this.builderState.addNode(newNode);
      this.builderState.selectNode(newNode);
    } catch (error) {
      console.error('Failed to parse dropped data:', error);
    }
  }

  isPlaceholder(label: string): boolean {
    if (!label) return true;
    const l = label.trim().toLowerCase();
    return l === 'untitled section' || l === 'untitled group' || l === 'new section' || l === 'new group';
  }

  shouldShowClickHelper(node: CanvasNode): boolean {
    if (node.type === 'start' || node.type === 'end') {
      return false;
    }
    if (node.type === 'group') {
      return !node.description;
    }
    if (node.type === 'assessment') {
      return !node.config?.questionsCount && !node.config?.approximateDurationMinutes;
    }
    return !node.description;
  }

  startEditingLabel(node: CanvasNode): void {
    if (node.type === 'start' || node.type === 'end') return;
    this.editingNodeId.set(node.id);
    setTimeout(() => {
      const input = document.querySelector('.node-label-input') as HTMLInputElement;
      if (input) {
        input.focus();
        input.select();
      }
    }, 50);
  }

  stopEditingLabel(node: CanvasNode, newValue: string): void {
    const trimmed = newValue.trim();
    if (trimmed && trimmed !== node.label) {
      this.builderState.updateNode(node.id, { label: trimmed });
    }
    this.editingNodeId.set(null);
  }

  cancelEditingLabel(): void {
    this.editingNodeId.set(null);
  }

  /**
   * Start dragging a node
   */
  startDragging(event: MouseEvent, node: CanvasNode): void {
    event.preventDefault();
    event.stopPropagation();

    this.isDragging.set(true);
    this.draggingNode.set(node);

    // Store offset from mouse to node top-left
    const nodeElement = (event.target as HTMLElement).closest('.canvas-node') as HTMLElement;
    if (nodeElement) {
      const rect = nodeElement.getBoundingClientRect();
      this.dragOffsetX.set(event.clientX - rect.left);
      this.dragOffsetY.set(event.clientY - rect.top);
    } else {
      this.dragOffsetX.set(event.clientX);
      this.dragOffsetY.set(event.clientY);
    }

    this.builderState.selectNode(node);
  }

  /**
   * Select node when clicked
   */
  selectNode(node: CanvasNode): void {
    this.builderState.selectNode(node);
  }

  /**
   * Select edge when clicked
   */
  selectEdge(edge: CanvasEdge): void {
    this.builderState.selectEdge(edge);
  }

  /**
   * Start connection from source node
   */
  startConnection(event: MouseEvent, nodeId: string): void {
    event.stopPropagation();
    this.connectingNodeId.set(nodeId);
  }

  /**
   * Complete connection to target node
   */
  completeConnection(targetNodeId: string): void {
    const sourceNodeId = this.connectingNodeId();
    if (!sourceNodeId || sourceNodeId === targetNodeId) {
      this.connectingNodeId.set(null);
      this.connectionPreviewEnd.set(null);
      return;
    }

    const edge: CanvasEdge = {
      id: crypto.randomUUID(),
      sourceNodeId,
      targetNodeId,
      label: '',
      priority: 1,
      isDefault: false,
      conditions: {
        operator: 'AND',
        rules: []
      }
    };

    this.builderState.addEdge(edge);
    this.connectingNodeId.set(null);
    this.connectionPreviewEnd.set(null);
  }

  /**
   * Cancel connection
   */
  cancelConnection(): void {
    this.connectingNodeId.set(null);
    this.connectionPreviewEnd.set(null);
  }

  // Zoom control helpers
  zoomIn(): void {
    this.builderState.zoomCanvas(this.canvasState().zoom + 0.05);
  }

  zoomOut(): void {
    this.builderState.zoomCanvas(this.canvasState().zoom - 0.05);
  }

  resetZoom(): void {
    this.builderState.zoomCanvas(0.7);
  }

  getZoomPercentage(): string {
    return Math.round(this.canvasState().zoom * 100) + '%';
  }

  /**
   * Get node center X coordinate
   */
  getNodeCenterX(nodeId: string): number {
    const node = this.nodes().find(n => n.id === nodeId);
    return node ? node.position.x + 125 : 0; // 125px = half of node width (250px)
  }

  /**
   * Get node center Y coordinate
   */
  getNodeCenterY(nodeId: string): number {
    const node = this.nodes().find(n => n.id === nodeId);
    return node ? node.position.y + 34 : 0; // 34px = half of node height (68px)
  }

  /**
   * Get curved bezier path for connections
   */
  getConnectionPath(edge: CanvasEdge): string {
    const source = this.nodes().find(n => n.id === edge.sourceNodeId);
    const target = this.nodes().find(n => n.id === edge.targetNodeId);
    if (!source || !target) return '';

    let x1 = source.position.x + 125;
    const y1 = source.position.y + 68; // bottom of source node

    // For groups, branch left or right based on target x position
    if ((source.type as any) === 'group') {
      if (target.position.x < source.position.x + 50) {
        x1 = source.position.x + (250 * 0.33); // Left output
      } else {
        x1 = source.position.x + (250 * 0.66); // Right output
      }
    }

    const x2 = target.position.x + 125; // center of target node
    const y2 = target.position.y; // top of target node

    const dy = Math.abs(y2 - y1);
    const cpY1 = y1 + Math.max(25, dy * 0.4);
    const cpY2 = y2 - Math.max(25, dy * 0.4);

    return `M ${x1} ${y1} C ${x1} ${cpY1}, ${x2} ${cpY2}, ${x2} ${y2}`;
  }

  /**
   * Get edge path CSS class
   */
  getEdgeClass(edge: CanvasEdge): string {
    const source = this.nodes().find(n => n.id === edge.sourceNodeId);
    const classes = ['edge-line'];
    if ((source?.type as any) === 'group') {
      classes.push('dashed-purple');
    } else {
      classes.push('solid-gray');
    }
    if (this.selectedEdge()?.id === edge.id) {
      classes.push('selected');
    }
    return classes.join(' ');
  }

  /**
   * Get CSS class for node styling
   */
  getNodeClass(node: CanvasNode): string {
    const classes = ['canvas-node', `node-type-${node.type}`];
    if (this.selectedNode()?.id === node.id) {
      classes.push('selected');
    }
    return classes.join(' ');
  }

  /**
   * Get icon for node type
   */
  getNodeMaterialIcon(type: string): string {
    const icons: { [key: string]: string } = {
      'start': 'play_circle_outline',
      'end': 'stop_circle',
      'unit': 'menu_book',
      'assessment': 'crop_din',
      'group': 'layers'
    };
    return icons[type] || 'circle';
  }

  isGroupNode(node: CanvasNode): boolean {
    return (node.type as any) === 'group';
  }

  isStartNode(node: CanvasNode): boolean {
    return node.type === 'start';
  }

  isEndNode(node: CanvasNode): boolean {
    return node.type === 'end';
  }

  shouldShowOutput(node: CanvasNode): boolean {
    const t = node.type as any;
    return t !== 'group' && t !== 'end';
  }

  /**
   * Handle mouse move for dragging
   */
  @HostListener('window:mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    const node = this.draggingNode();
    if (!node || !this.isDragging()) {
      return;
    }

    // Calculate new position
    const canvasElement = document.querySelector('.canvas-container') as HTMLElement;
    if (!canvasElement) return;

    const rect = canvasElement.getBoundingClientRect();
    const zoom = this.canvasState().zoom;
    
    // Scale coordinates by dividing by zoom factor
    const x = Math.max(0, (event.clientX - rect.left - this.dragOffsetX()) / zoom);
    const y = Math.max(0, (event.clientY - rect.top - this.dragOffsetY()) / zoom);

    this.builderState.updateNodePosition(node.id, x, y);

    // Update connection preview if connecting
    if (this.connectingNodeId()) {
      this.connectionPreviewEnd.set({ x: (event.clientX - rect.left) / zoom, y: (event.clientY - rect.top) / zoom });
    }
  }

  /**
   * Handle mouse up - stop dragging
   */
  @HostListener('window:mouseup')
  onMouseUp(): void {
    this.isDragging.set(false);
    this.draggingNode.set(null);
  }

  /**
   * Handle key press - delete selected node or edge
   */
  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    // Ignore keystrokes if the user is typing in an input field
    const target = event.target as HTMLElement;
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable) {
      return;
    }

    if (event.key === 'Delete' || event.key === 'Backspace') {
      const selected = this.selectedNode();
      if (selected) {
        this.builderState.removeNode(selected.id);
        return;
      }

      const selectedEdge = this.selectedEdge();
      if (selectedEdge) {
        this.builderState.removeEdge(selectedEdge.id);
        return;
      }
    }

    // Escape to deselect
    if (event.key === 'Escape') {
      this.builderState.clearSelection();
      this.cancelConnection();
    }
  }

  /**
   * Check if node is selected
   */
  isNodeSelected(nodeId: string): boolean {
    return this.selectedNode()?.id === nodeId;
  }
}