import { Component, inject, computed, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, FormArray, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { BuilderStateService } from '../../services/builder-state.service';
import { CanvasNode } from '../../models/canvas-node.model';
import { CanvasEdge, EdgeRule } from '../../models/canvas-edge.model';

@Component({
  selector: 'app-properties-panel',
  templateUrl: './properties-panel.component.html',
  styleUrls: ['./properties-panel.component.css']
})
export class PropertiesPanelComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private builderState = inject(BuilderStateService);

  nodeForm!: FormGroup;
  edgeForm!: FormGroup;

  selectedNode = this.builderState.selectedNode;
  selectedEdge = this.builderState.selectedEdge;
  allNodes = this.builderState.nodes;

  private nodeSub?: Subscription;
  private edgeSub?: Subscription;
  private nodeFormSub?: Subscription;
  private edgeFormSub?: Subscription;
  private lastSelectedNodeId?: string;

  // Compute incoming edges for the selected node (Assignment Conditions)
  incomingEdges = computed(() => {
    const node = this.selectedNode();
    if (!node) return [];
    return this.builderState.edges().filter(e => e.targetNodeId === node.id);
  });

  // Lists for dropdown options
  metricsList = [
    { value: 'completion', label: 'Completion' },
    { value: 'passed', label: 'Passed' },
    { value: 'score', label: 'Score' },
    { value: 'score_range', label: 'Score Range' },
    { value: 'percentage_completion', label: 'Percentage Completion' },
    { value: 'time_spent_minutes', label: 'Time Spent (Minutes)' }
  ];

  operatorsList = [
    { value: 'eq', label: 'Equals (==)' },
    { value: 'ne', label: 'Not Equals (!=)' },
    { value: 'gt', label: 'Greater Than (>)' },
    { value: 'gte', label: 'Greater Than or Equals (>=)' },
    { value: 'lt', label: 'Less Than (<)' },
    { value: 'lte', label: 'Less Than or Equals (<=)' },
    { value: 'between', label: 'Between' }
  ];

  ngOnInit() {
    this.initForms();

    // Subscribe to state selectedNode$
    this.nodeSub = this.builderState.selectedNode$.subscribe(node => {
      if (node) {
        this.patchNodeForm(node);
      } else {
        this.lastSelectedNodeId = undefined;
      }
    });

    // Subscribe to state selectedEdge$
    this.edgeSub = this.builderState.selectedEdge$.subscribe(edge => {
      if (edge) {
        this.patchEdgeForm(edge);
      }
    });
  }

  ngOnDestroy() {
    this.nodeSub?.unsubscribe();
    this.edgeSub?.unsubscribe();
    this.nodeFormSub?.unsubscribe();
    this.edgeFormSub?.unsubscribe();
  }

  initForms() {
    this.nodeForm = this.fb.group({
      label: ['', Validators.required],
      description: [''],
      approximateDurationMinutes: [0, [Validators.min(0), Validators.max(600)]],
      questionsCount: [0, [Validators.min(0), Validators.max(1000)]],
      difficulty: [''],
      maxScore: [100, [Validators.min(1)]],
      passingScore: [50, [Validators.min(0)]]
    });

    this.edgeForm = this.fb.group({
      label: [''],
      priority: [1, [Validators.required, Validators.min(1)]],
      isDefault: [false],
      operator: ['AND', Validators.required],
      rules: this.fb.array([])
    });
  }

  // Node Properties Actions
  patchNodeForm(node: CanvasNode) {
    this.nodeFormSub?.unsubscribe();

    this.nodeForm.patchValue({
      label: node.label || '',
      description: node.description || '',
      approximateDurationMinutes: node.config?.approximateDurationMinutes || 0,
      questionsCount: node.config?.questionsCount || 0,
      difficulty: node.config?.difficulty || '',
      maxScore: node.config?.assessment?.maxScore || 100,
      passingScore: node.config?.assessment?.passingScore || 50
    }, { emitEvent: false });

    // Only auto-focus and select if the node ID has actually changed (avoid focusing while typing)
    if (this.lastSelectedNodeId !== node.id) {
      this.lastSelectedNodeId = node.id;
      setTimeout(() => {
        const input = document.querySelector('.properties-container input[formControlName="label"]') as HTMLInputElement;
        if (input) {
          input.focus();
          input.select();
        }
      }, 50);
    }

    this.nodeFormSub = this.nodeForm.valueChanges.subscribe(val => {
      const currentNode = this.selectedNode();
      if (currentNode && this.nodeForm.valid) {
        const updates: Partial<CanvasNode> = {
          label: val.label,
          description: val.description,
          config: {
            ...currentNode.config,
            approximateDurationMinutes: Number(val.approximateDurationMinutes),
            questionsCount: Number(val.questionsCount),
            difficulty: val.difficulty
          }
        };

        if (currentNode.type === 'assessment') {
          updates.config = {
            approximateDurationMinutes: Number(val.approximateDurationMinutes),
            questionsCount: Number(val.questionsCount),
            difficulty: val.difficulty,
            assessment: {
              maxScore: Number(val.maxScore),
              passingScore: Number(val.passingScore)
            }
          };
        }

        this.builderState.updateNode(currentNode.id, updates);
      }
    });
  }

  // Edge Properties Actions
  get rules(): FormArray {
    return this.edgeForm.get('rules') as FormArray;
  }

  patchEdgeForm(edge: CanvasEdge) {
    this.edgeFormSub?.unsubscribe();

    this.edgeForm.patchValue({
      label: edge.label || '',
      priority: edge.priority || 1,
      isDefault: edge.isDefault || false,
      operator: edge.conditions?.operator || 'AND'
    }, { emitEvent: false });

    // Clean and rebuild rule formgroups
    this.rules.clear({ emitEvent: false });
    const rulesList = edge.conditions?.rules || [];
    rulesList.forEach(rule => {
      this.rules.push(this.createRuleGroup(rule), { emitEvent: false });
    });

    this.edgeFormSub = this.edgeForm.valueChanges.subscribe(val => {
      const currentEdge = this.selectedEdge();
      if (currentEdge && this.edgeForm.valid) {
        const rulesMapped: EdgeRule[] = val.rules.map((r: any) => {
          const sourceNode = this.builderState.getNode(r.sourceNodeId);
          const sourceType = sourceNode && sourceNode.type === 'unit' ? 'unit' : 'assessment';

          const mappedRule: EdgeRule = {
            id: r.id || crypto.randomUUID(),
            sourceNodeId: r.sourceNodeId,
            sourceType: sourceType,
            metric: r.metric,
            operator: r.operator
          };

          // Handle dynamic structure based on metric type
          if (r.metric === 'score_range' || r.operator === 'between') {
            mappedRule.range = {
              min: Number(r.rangeMin),
              max: Number(r.rangeMax),
              minInclusive: !!r.rangeMinInclusive,
              maxInclusive: !!r.rangeMaxInclusive
            };
          } else if (r.metric === 'completion' || r.metric === 'passed') {
            mappedRule.value = r.value === 'true' || r.value === true;
          } else {
            mappedRule.value = Number(r.value);
          }

          return mappedRule;
        });

        const updates: Partial<CanvasEdge> = {
          label: val.label,
          priority: Number(val.priority),
          isDefault: !!val.isDefault,
          conditions: {
            operator: val.operator,
            rules: rulesMapped
          }
        };

        this.builderState.updateEdge(currentEdge.id, updates);
      }
    });
  }

  createRuleGroup(rule?: EdgeRule): FormGroup {
    return this.fb.group({
      id: [rule?.id || crypto.randomUUID()],
      sourceNodeId: [rule?.sourceNodeId || '', Validators.required],
      metric: [rule?.metric || 'score', Validators.required],
      operator: [rule?.operator || 'eq', Validators.required],
      value: [rule?.value !== undefined ? rule.value : '50'],
      rangeMin: [rule?.range?.min !== undefined ? rule.range.min : 0],
      rangeMax: [rule?.range?.max !== undefined ? rule.range.max : 100],
      rangeMinInclusive: [rule?.range?.minInclusive !== undefined ? rule.range.minInclusive : true],
      rangeMaxInclusive: [rule?.range?.maxInclusive !== undefined ? rule.range.maxInclusive : true]
    });
  }

  addRule() {
    const edge = this.selectedEdge();
    if (!edge) return;

    // Use edge source node if valid, else default to start node
    const defaultNodeId = edge.sourceNodeId || this.allNodes().find(n => n.type !== 'end')?.id || '';
    const newRule: EdgeRule = {
      id: crypto.randomUUID(),
      sourceType: 'assessment',
      sourceNodeId: defaultNodeId,
      metric: 'score',
      operator: 'gte',
      value: 50
    };
    this.rules.push(this.createRuleGroup(newRule));
    this.edgeForm.markAsDirty();
    this.edgeForm.updateValueAndValidity();
  }

  removeRule(index: number) {
    this.rules.removeAt(index);
    this.edgeForm.markAsDirty();
    this.edgeForm.updateValueAndValidity();
  }

  // Node Helpers
  isStartNode(node: CanvasNode): boolean {
    return node.type === 'start';
  }

  isEndNode(node: CanvasNode): boolean {
    return node.type === 'end';
  }

  isGroupNode(node: CanvasNode): boolean {
    return node.type === 'group';
  }

  shouldShowSectionDetails(node: CanvasNode): boolean {
    return node.type !== 'start' && node.type !== 'end' && node.type !== 'group';
  }

  deleteNode(nodeId: string): void {
    const node = this.builderState.getNode(nodeId);
    if (node && this.isStartNode(node)) {
      alert('The Start node cannot be deleted.');
      return;
    }
    if (confirm('Are you sure you want to delete this component?')) {
      this.builderState.removeNode(nodeId);
    }
  }

  // Assignment conditions helper for the selected node's incoming edges
  updateIncomingEdgeSource(edgeId: string, event: Event): void {
    const sourceNodeId = (event.target as HTMLSelectElement).value;
    this.builderState.updateEdge(edgeId, { sourceNodeId });
  }

  updateIncomingEdgeRuleOperator(edgeId: string, event: Event): void {
    const operator = (event.target as HTMLSelectElement).value;
    const edge = this.builderState.getEdge(edgeId);
    if (edge) {
      const currentRule = edge.conditions?.rules?.[0] || {
        id: crypto.randomUUID(),
        sourceType: 'assessment',
        sourceNodeId: edge.sourceNodeId,
        metric: 'score',
        operator: 'eq',
        value: 50
      };
      
      const newRule = { ...currentRule, operator };
      
      this.builderState.updateEdge(edgeId, {
        conditions: {
          operator: edge.conditions?.operator || 'AND',
          rules: [newRule]
        }
      });
    }
  }

  updateIncomingEdgeRuleValue(edgeId: string, event: Event): void {
    const value = parseInt((event.target as HTMLInputElement).value, 10) || 0;
    const edge = this.builderState.getEdge(edgeId);
    if (edge) {
      const currentRule = edge.conditions?.rules?.[0] || {
        id: crypto.randomUUID(),
        sourceType: 'assessment',
        sourceNodeId: edge.sourceNodeId,
        metric: 'score',
        operator: 'eq',
        value: 50
      };
      
      const newRule = { ...currentRule, value };
      
      this.builderState.updateEdge(edgeId, {
        conditions: {
          operator: edge.conditions?.operator || 'AND',
          rules: [newRule]
        }
      });
    }
  }

  addCondition(): void {
    const node = this.selectedNode();
    if (!node) return;

    const firstNode = this.allNodes().find(n => n.id !== node.id);
    if (!firstNode) return;

    const edge: CanvasEdge = {
      id: crypto.randomUUID(),
      sourceNodeId: firstNode.id,
      targetNodeId: node.id,
      conditions: {
        operator: 'AND',
        rules: [
          {
            id: crypto.randomUUID(),
            sourceType: 'assessment',
            sourceNodeId: firstNode.id,
            metric: 'score',
            operator: 'gte',
            value: 50
          }
        ]
      }
    };
    this.builderState.addEdge(edge);
  }

  removeEdgeCondition(edgeId: string): void {
    this.builderState.removeEdge(edgeId);
  }
}
