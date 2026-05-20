export interface CanvasEdge {

  id: string;

  sourceNodeId: string;

  targetNodeId: string;

  label?: string;

  priority?: number;

  isDefault?: boolean;

  conditions: {

    operator: 'AND' | 'OR';

    rules: EdgeRule[];

  };

}

export interface EdgeRule {
  id: string;
  sourceType: 'assessment' | 'unit';
  sourceNodeId: string;
  metric: string;
  operator: string;
  value?: any;
  range?: {
    min: number;
    max: number;
    minInclusive?: boolean;
    maxInclusive?: boolean;
  };
}

export type ConditionRule = EdgeRule;