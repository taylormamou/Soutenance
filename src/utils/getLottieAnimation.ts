// src/utils/getLottieAnimation.ts
import { lottieAnimations } from 'src/constants/lottieAnimations';

type AnimationKey = keyof typeof lottieAnimations;

// Normalise un texte : minuscules + supprime accents + supprime espaces/tirets
const normalize = (str: string): string =>
  str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // retire les diacritiques (accents)
    .replace(/[\s\-']/g, '');        // retire espaces, tirets, apostrophes

export const getLottieAnimation = (text: string) => {
  if (!text) return lottieAnimations.default;

  const normalized = normalize(text);

  // 1. Correspondance exacte sur une clé du dictionnaire
  for (const key of Object.keys(lottieAnimations) as AnimationKey[]) {
    if (key === 'default') continue;
    if (normalized === normalize(key)) return lottieAnimations[key];
  }

  // 2. Correspondance partielle : le texte contient le mot-clé
  for (const key of Object.keys(lottieAnimations) as AnimationKey[]) {
    if (key === 'default') continue;
    if (normalized.includes(normalize(key))) return lottieAnimations[key];
  }

  // 3. Synonymes et variantes explicites
  if (/bonjour|salut|hello|coucou|bjr/.test(normalized))      return lottieAnimations.bonjour;
  if (/merci|thx|thanks/.test(normalized))                     return lottieAnimations.merci;
  if (/oui|yes|daccord|ok/.test(normalized))                   return lottieAnimations.oui;
  if (/non|no|jamais|pas/.test(normalized))                    return lottieAnimations.non;
  if (/aurevoir|bye|ciao|adieu|abientot/.test(normalized))     return lottieAnimations.aurevoir;
  if (/commentcava|cava|commentvas/.test(normalized))          return lottieAnimations.cava;
  if (/silvousplait|silteplaît|stp|svp/.test(normalized))      return lottieAnimations.silvousplait;
  if (/pardon|desole|excuse/.test(normalized))                 return lottieAnimations.pardon;
  if (/jetaime|iloveyou/.test(normalized))                     return lottieAnimations.jetaime;
  if (/super|genial|bravo|parfait/.test(normalized))           return lottieAnimations.super;
  if (/maman|mere|mom/.test(normalized))                       return lottieAnimations.maman;
  if (/papa|pere|dad/.test(normalized))                        return lottieAnimations.papa;

  // 4. Fallback : première lettre du texte
  const firstChar = normalized[0] as AnimationKey;
  if (firstChar && firstChar in lottieAnimations) return lottieAnimations[firstChar];

  return lottieAnimations.default;
};