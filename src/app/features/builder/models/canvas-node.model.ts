export interface CanvasNode {

  id: string;

  componentId: string;

  type: 'start' | 'unit' | 'assessment' | 'end' | 'group';

  label: string;

  description?: string;

  position: {

    x: number;

    y: number;

  };

  config?: {

    approximateDurationMinutes?: number;

    questionsCount?: number;

    difficulty?: string;

    assessment?: {

      maxScore: number;

      passingScore: number;

    };

  };

}