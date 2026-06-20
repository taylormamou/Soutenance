import { useState } from 'react';
import { DetectionObjet } from './types';

export const useObjectDetection = () => {
  const [objects, setObjects] = useState<DetectionObjet[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scan = async (frame: any) => {
    setLoading(true);
    setError(null);
    try {
      // Simulation pour l'instant (à remplacer par YOLO)
      const fakeObjects: DetectionObjet[] = [
        { label: "Bouteille", confidence: 0.92, details: "Bouteille en plastique de 50cl" },
        { label: "Téléphone", confidence: 0.85, details: "Smartphone Android" },
      ];
      setObjects(fakeObjects);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return { objects, loading, error, scan };
};