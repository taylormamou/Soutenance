// src/features/sign-recognition/signTemplates.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LetterTemplate } from './types';

const STORAGE_KEY = '@mirror/lsf_letter_templates';

/** Seuil de similarité cosinus au-dessus duquel on considère une lettre reconnue. */
export const MATCH_THRESHOLD = 0.93;

/**
 * Transforme les 21 landmarks bruts {x,y,z} (0..1, coords relatives à l'image)
 * en un vecteur normalisé indépendant de la position/taille de la main dans le cadre :
 * - translation : on recentre sur le poignet (landmark 0)
 * - échelle     : on divise par la distance poignet -> base du majeur (landmark 9)
 * On ne garde que x,y (le z de MediaPipe est moins fiable en mono-caméra).
 */
export function landmarksToVector(landmarks: { x: number; y: number; z?: number }[]): number[] {
  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const scale = Math.hypot(middleMcp.x - wrist.x, middleMcp.y - wrist.y) || 1;

  const vector: number[] = [];
  for (const lm of landmarks) {
    vector.push((lm.x - wrist.x) / scale, (lm.y - wrist.y) / scale);
  }
  return vector;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/** Renvoie la lettre la plus proche du vecteur donné, ou null si rien ne dépasse le seuil. */
export function matchLetter(
  vector: number[],
  templates: LetterTemplate[],
  threshold: number = MATCH_THRESHOLD
): { letter: string; score: number } | null {
  let best: { letter: string; score: number } | null = null;
  for (const t of templates) {
    const score = cosineSimilarity(vector, t.vector);
    if (!best || score > best.score) best = { letter: t.letter, score };
  }
  if (best && best.score >= threshold) return best;
  return null;
}

export async function loadTemplates(): Promise<LetterTemplate[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as LetterTemplate[];
  } catch {
    return [];
  }
}

export async function saveTemplate(letter: string, vector: number[]): Promise<LetterTemplate[]> {
  const templates = await loadTemplates();
  const filtered = templates.filter(t => t.letter !== letter.toUpperCase());
  filtered.push({ letter: letter.toUpperCase(), vector, recordedAt: Date.now() });
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  return filtered;
}

export async function clearTemplates(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export const LSF_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');