// src/utils/playbackSequence.ts
import { buildSignSequence, SignItem } from './signSequence';

export type PlaybackItem =
  | { type: 'video'; word: string; url: string }
  | { type: 'fingerspell'; word: string; sequence: SignItem[] };

/**
 * Découpe le texte en mots. Pour chaque mot :
 * - s'il existe dans `videoIndex` (dictionnaire de signes connus) → clip vidéo
 * - sinon → épellation lettre par lettre (dactylologie, déjà construite)
 *
 * `videoIndex` : { "bonjour": "https://.../bonjour.mp4", ... }
 * (clés en minuscules, accents conservés)
 *
 * Utilise cette version quand tu n'as qu'une phrase brute (pas de glosses IA).
 */
export function buildPlaybackSequence(
  text: string,
  videoIndex: Record<string, string>
): PlaybackItem[] {
  const cleaned = text.trim();
  if (!cleaned) return [];

  const words = cleaned.split(/[^\p{L}'-]+/u).filter((w) => w.length > 0);

  return words.map((word) => {
    const key = word.toLowerCase();
    const url = videoIndex[key];
    if (url) {
      return { type: 'video', word, url } as PlaybackItem;
    }
    return { type: 'fingerspell', word, sequence: buildSignSequence(word) } as PlaybackItem;
  });
}

/**
 * Variante quand les glosses sont déjà segmentés en amont (ex. par l'IA,
 * qui renvoie signs: ["bonjour", "ca-va", "bien"] au lieu d'une phrase brute).
 * Évite de re-découper par espaces côté client — plus fiable, à préférer
 * quand l'edge function renvoie `signs`.
 */
export function buildPlaybackSequenceFromGlosses(
  glosses: string[],
  videoIndex: Record<string, string>
): PlaybackItem[] {
  return glosses
    .map((g) => g.trim())
    .filter(Boolean)
    .map((gloss) => {
      const key = gloss.toLowerCase();
      const url = videoIndex[key];
      if (url) {
        return { type: 'video', word: gloss, url } as PlaybackItem;
      }
      return { type: 'fingerspell', word: gloss, sequence: buildSignSequence(gloss) } as PlaybackItem;
    });
}