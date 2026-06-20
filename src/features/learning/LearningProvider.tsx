// src/features/learning/LearningProvider.tsx
import React, { createContext, useContext } from 'react';
import { useLearning } from './useLearning';
import { LearningContextType } from './types';

const LearningContext = createContext<LearningContextType | undefined>(undefined);

export function LearningProvider({ children }: { children: React.ReactNode }) {
  const learning = useLearning();

  return (
    <LearningContext.Provider value={learning}>
      {children}
    </LearningContext.Provider>
  );
}

export const useLearningContext = () => {
  const context = useContext(LearningContext);
  if (!context) {
    throw new Error('useLearningContext doit être utilisé à l’intérieur d’un LearningProvider');
  }
  return context;
};