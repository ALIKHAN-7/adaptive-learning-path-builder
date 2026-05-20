import { Component, OnInit } from '@angular/core';
import { inject } from '@angular/core';
import { ApiService } from 'src/app/services/api.service';
import { BuilderStateService } from '../../services/builder-state.service';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-builder-page',
  templateUrl: './builder-page.component.html',
  styleUrls: ['./builder-page.component.css']
})
export class BuilderPageComponent implements OnInit {
  private api = inject(ApiService);
  private builderState = inject(BuilderStateService);

  isSaving = false;
  saveStatusText = 'Save Draft';

  ngOnInit() {
    this.api
      .getLearningPaths()
      .pipe(
        catchError(error => {
          console.warn('No saved learning path found, loading defaults.', error);
          return of(null);
        })
      )
      .subscribe((response: any) => {
        if (response && Array.isArray(response) && response.length > 0) {
          const firstPath = response[0];
          if (firstPath.jsonData) {
            try {
              const data = JSON.parse(firstPath.jsonData);
              
              // Load full learning path metadata and layout
              const loadData = {
                id: firstPath.id ? String(firstPath.id) : (data.id || 'lp-sat-adaptive-001'),
                name: firstPath.name || data.name || 'SAT Adaptive Path',
                description: firstPath.description || data.description || '',
                status: firstPath.status || data.status || 'draft',
                version: firstPath.version || data.version || 1,
                nodes: data.nodes || [],
                edges: data.edges || [],
                canvas: data.canvas || { zoom: 1, offsetX: 0, offsetY: 0 }
              };
              
              this.builderState.loadLearningPath(loadData);
              console.log('Successfully loaded path state:', loadData);
            } catch (e) {
              console.error('Failed to parse saved json data', e);
            }
          }
        }
      });
  }

  serializePayload(): any {
    // 1. Map nodes according to schema (additionalProperties: false)
    const nodesPayload = this.builderState.nodes().map(node => {
      const nodePayload: any = {
        id: node.id,
        componentId: node.componentId || node.id,
        type: node.type,
        label: node.label,
        position: {
          x: Math.round(node.position.x),
          y: Math.round(node.position.y)
        }
      };

      if (node.description) {
        nodePayload.description = node.description;
      }

      // Configure approximate duration and assessment parameters based on node type
      if (node.type === 'assessment') {
        nodePayload.config = {
          approximateDurationMinutes: Number(node.config?.approximateDurationMinutes || 0),
          assessment: {
            maxScore: Number(node.config?.assessment?.maxScore || 100),
            passingScore: Number(node.config?.assessment?.passingScore || 50)
          }
        };
      } else if (node.type === 'unit') {
        nodePayload.config = {
          approximateDurationMinutes: Number(node.config?.approximateDurationMinutes || 0)
        };
      }

      return nodePayload;
    });

    // 2. Map edges according to schema (additionalProperties: false)
    const edgesPayload = this.builderState.edges().map(edge => {
      // Filter out invalid/incomplete rules
      const rules = (edge.conditions?.rules || [])
        .filter(r => r.sourceNodeId && r.metric && r.operator)
        .map(rule => {
          const sourceNode = this.builderState.getNode(rule.sourceNodeId);
          const sourceType = sourceNode && sourceNode.type === 'unit' ? 'unit' : 'assessment';

          const rulePayload: any = {
            id: rule.id || crypto.randomUUID(),
            sourceType: sourceType,
            sourceNodeId: rule.sourceNodeId,
            metric: rule.metric,
            operator: rule.operator
          };

          // Format value/range based on selected metric/operator type
          if (rule.metric === 'score_range' || rule.operator === 'between') {
            rulePayload.range = {
              min: rule.range?.min !== undefined ? Number(rule.range.min) : 0,
              max: rule.range?.max !== undefined ? Number(rule.range.max) : 100,
              minInclusive: rule.range?.minInclusive !== undefined ? !!rule.range.minInclusive : true,
              maxInclusive: rule.range?.maxInclusive !== undefined ? !!rule.range.maxInclusive : true
            };
          } else if (rule.metric === 'completion' || rule.metric === 'passed') {
            rulePayload.value = rule.value === 'true' || rule.value === true;
          } else {
            rulePayload.value = Number(rule.value);
          }

          return rulePayload;
        });

      const edgePayload: any = {
        id: edge.id,
        sourceNodeId: edge.sourceNodeId,
        targetNodeId: edge.targetNodeId,
        conditions: {
          operator: edge.conditions?.operator || 'AND',
          rules: rules
        }
      };

      if (edge.label) {
        edgePayload.label = edge.label;
      }
      if (edge.priority !== undefined) {
        edgePayload.priority = Number(edge.priority);
      }
      if (edge.isDefault !== undefined) {
        edgePayload.isDefault = !!edge.isDefault;
      }

      return edgePayload;
    });

    // 3. Build overall payload conforming to learning-path.schema.json
    return {
      id: this.builderState.id(),
      name: this.builderState.name(),
      description: this.builderState.description() || '',
      status: this.builderState.status() || 'draft',
      version: this.builderState.version() || 1,
      canvas: {
        zoom: Number(this.builderState.canvasState().zoom.toFixed(2)),
        offsetX: Math.round(this.builderState.canvasState().offsetX),
        offsetY: Math.round(this.builderState.canvasState().offsetY)
      },
      nodes: nodesPayload,
      edges: edgesPayload
    };
  }

  saveLearningPath() {
    this.isSaving = true;
    this.saveStatusText = 'Saving...';

    const payload = this.serializePayload();
    console.log('[BuilderPageComponent] Saving payload:', JSON.stringify(payload, null, 2));

    this.api
      .saveLearningPath(payload)
      .subscribe({
        next: (response: any) => {
          console.log('[BuilderPageComponent] Saved successfully', response);
          this.saveStatusText = 'Saved!';
          
          // Refresh path metadata if returned from backend
          if (response && response.id) {
            this.builderState.id.set(String(response.id));
          }

          setTimeout(() => {
            this.isSaving = false;
            this.saveStatusText = 'Save Draft';
          }, 2000);
        },
        error: (err) => {
          console.error('[BuilderPageComponent] Save failed', err);
          const errorMsg = err.error?.error || err.message || 'Validation failed. Please verify the graph structure.';
          this.saveStatusText = 'Error!';
          alert('Error saving learning path: ' + errorMsg);
          setTimeout(() => {
            this.isSaving = false;
            this.saveStatusText = 'Save Draft';
          }, 3000);
        }
      });
  }

  loadLearningPath() {
    this.api
      .getLearningPath(1)
      .subscribe((response: any) => {
        if (response && response.jsonData) {
          const data = JSON.parse(response.jsonData);
          
          const loadData = {
            id: response.id ? String(response.id) : (data.id || 'lp-sat-adaptive-001'),
            name: response.name || data.name || 'SAT Adaptive Path',
            description: response.description || data.description || '',
            status: response.status || data.status || 'draft',
            version: response.version || data.version || 1,
            nodes: data.nodes || [],
            edges: data.edges || [],
            canvas: data.canvas || { zoom: 1, offsetX: 0, offsetY: 0 }
          };

          this.builderState.loadLearningPath(loadData);
          alert('Path Loaded Successfully');
        }
      });
  }

  resetToDemoTemplate() {
    if (confirm('Are you sure you want to reset the canvas to the demo defaults? This will overwrite your current draft.')) {
      this.builderState.loadDefaultMockup();
    }
  }
}
