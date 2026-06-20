export interface DetectionObjet {
    label: string;
    confidence: number;
    details?: string;
    boundingBox?: any;
  }