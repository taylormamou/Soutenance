// src/features/sign-recognition/types.ts

export interface SignResult {
  texte: string;
  confiance: number;
  gesteNom?: string;
}

export interface LetterTemplate {
  letter: string;
  vector: number[]; // 21 landmarks x (x,y) normalisés = 42 valeurs
  recordedAt: number;
}

export type RecognitionStatus = 'idle' | 'no_hand' | 'searching' | 'holding' | 'confirmed';