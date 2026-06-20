// src/features/object-detection/ObjectDetectionProvider.tsx
import React, { createContext, useContext, useState } from 'react';
import { DetectionObjet } from './types';
import { useObjectDetection } from './useobjectdetection';

interface ObjectDetectionContextType {
  objects: DetectionObjet[];
  loading: boolean;
  error: string | null;
  scan: (frame: any) => Promise<void>;
}

const ObjectDetectionContext = createContext<ObjectDetectionContextType | undefined>(undefined);

export function ObjectDetectionProvider({ children }: { children: React.ReactNode }) {
  const detection = useObjectDetection();

  return (
    <ObjectDetectionContext.Provider value={detection}>
      {children}
    </ObjectDetectionContext.Provider>
  );
}

export const useObjectDetectionContext = () => {
  const context = useContext(ObjectDetectionContext);
  if (!context) throw new Error('useObjectDetectionContext doit être utilisé dans un ObjectDetectionProvider');
  return context;
};