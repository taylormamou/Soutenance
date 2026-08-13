// src/utils/signSequence.ts
//
// Transforme un texte français en une séquence jouable de signes
// (dactylologie : lettre par lettre, mot par mot).

export type SignItem =
  | { type: 'letter'; letter: string; word: string; wordIndex: number; letterIndex: number }
  | { type: 'wordGap'; word: string; wordIndex: number };

/** Retire les accents (é -> e, ç -> c, etc.) */
function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/**
 * Découpe un texte en mots, puis chaque mot en lettres.
 * Ignore la ponctuation, garde uniquement A-Z.
 * Insère un `wordGap` entre chaque mot pour marquer la pause dans l'avatar.
 */
export function buildSignSequence(text: string): SignItem[] {
  if (!text?.trim()) return [];

  const cleaned = stripAccents(text.toUpperCase());
  const words = cleaned
    .split(/[^A-Z']+/) // sépare sur tout ce qui n'est pas une lettre (garde les apostrophes internes)
    .map(w => w.replace(/'/g, ''))
    .filter(w => w.length > 0);

  const sequence: SignItem[] = [];

  words.forEach((word, wordIndex) => {
    word.split('').forEach((letter, letterIndex) => {
      sequence.push({ type: 'letter', letter, word, wordIndex, letterIndex });
    });
    if (wordIndex < words.length - 1) {
      sequence.push({ type: 'wordGap', word, wordIndex });
    }
  });

  return sequence;
}

/** Nombre total de lettres réellement signées (hors wordGap) dans une séquence. */
export function countLetters(sequence: SignItem[]): number {
  return sequence.filter(s => s.type === 'letter').length;
}