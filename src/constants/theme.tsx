import { useColorScheme } from 'react-native';
import { useEffect, useState } from 'react';
import { useAppSettings } from 'src/context/AppSettingsContext';


// Palette 2026 – inclusive, contrast élevé (WCAG AA), vibrant mais doux
export const lightTheme = {
  background: '#F8FAFC',       // Très clair, reposant
  surface: '#FFFFFF',          // Cartes / overlays
  textPrimary: '#0F172A',      // Gris très foncé
  textSecondary: '#475569',
  primary: '#6366F1',          // Indigo moderne (accent principal)
  primaryDark: '#4F46E5',
  accent: '#EC4899',           // Rose magenta pour actions secondaires
  error: '#EF4444',
  success: '#10B981',
  border: 'rgba(226,232,240,0.8)',
  shadow: 'rgba(0,0,0,0.08)',
  glassBg: 'rgba(255,255,255,0.65)', // Pour glassmorphism léger
  blur: 12,
};

export const darkTheme = {
  background: '#0F172A',       // Slate 900 – profond mais pas noir pur
  surface: '#1E293B',          // Slate 800 pour cartes
  textPrimary: '#F1F5F9',
  textSecondary: '#CBD5E1',
  primary: '#818CF8',          // Indigo clair pour lisibilité
  primaryDark: '#6366F1',
  accent: '#F472B6',           // Rose plus doux en dark
  error: '#F87171',
  success: '#34D399',
  border: 'rgba(148,163,184,0.3)',
  shadow: 'rgba(0,0,0,0.4)',
  glassBg: 'rgba(30,41,59,0.65)',
  blur: 16,
};

export type Theme = typeof lightTheme;

export const useTheme = () => {
  const systemScheme = useColorScheme();
  const { themeMode } = useAppSettings(); // ✅ utiliser le context

  const currentTheme =
    themeMode === 'dark' ||
    (themeMode === 'system' && systemScheme === 'dark')
      ? darkTheme
      : lightTheme;

  return {
    theme: currentTheme,
    isDark: currentTheme === darkTheme,
  };
};