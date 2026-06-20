// src/features/sign-recognition/useSignRecognition.ts
import { useState } from 'react';
import { SignResult } from './types';

export const useSignRecognition = () => {
  const [result, setResult] = useState<SignResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recognizeSign = async (frame: any) => {
    setLoading(true);
    setError(null);
    try {
      // Simulation pour l'instant (à remplacer par vrai MediaPipe)
      const fakeResult: SignResult = {
        texte: "Bonjour, comment ça va aujourd'hui ?",
        confiance: 0.89,
        gesteNom: "Salutation"
      };
      setResult(fakeResult);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return { result, loading, error, recognizeSign };
};