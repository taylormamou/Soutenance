// src/features/sign-recognition/SignRecognitionProvider.tsx
import React, { createContext, useContext } from 'react';
import { useSignRecognition } from './UseSignRecognisation';
import { SignResult } from './types';

interface SignRecognitionContextType {
  result: SignResult | null;
  loading: boolean;
  recognize: (frame: any) => Promise<void>;
}

const SignRecognitionContext = createContext<SignRecognitionContextType | undefined>(undefined);

export function SignRecognitionProvider({ children }: { children: React.ReactNode }) {
  const sign = useSignRecognition();

  return (
    <SignRecognitionContext.Provider value={sign}>
      {children}
    </SignRecognitionContext.Provider>
  );
}

export const useSignRecognitionContext = () => {
  const context = useContext(SignRecognitionContext);
  if (!context) throw new Error('useSignRecognitionContext doit être utilisé dans un SignRecognitionProvider');
  return context;
};