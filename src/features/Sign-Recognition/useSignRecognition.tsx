// src/features/sign-recognition/useSignRecognition.ts
import { useState, useRef, useCallback, useEffect } from 'react';
import { supabase } from 'src/lib/supabase';
import { SignResult, RecognitionStatus, LetterTemplate } from './types';
import { landmarksToVector, matchLetter, loadTemplates } from './signTemplates';

const HOLD_MS = 600;      // durée pendant laquelle la même lettre doit être tenue pour être confirmée
const WORD_GAP_MS = 1100; // durée d'absence de main après un mot épelé avant validation automatique (= espace)

export const useSignRecognition = () => {
  const [status, setStatus] = useState<RecognitionStatus>('idle');
  const [currentLetter, setCurrentLetter] = useState<string | null>(null);
  const [spelledWord, setSpelledWord] = useState('');
  const [phraseWords, setPhraseWords] = useState<string[]>([]);
  const [result, setResult] = useState<SignResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Vrai pendant la fenêtre où la main est absente et un mot est en attente
  // de validation automatique — utile pour afficher un indicateur dans l'UI
  // ("mot validé dans un instant...") sans attendre le déclenchement.
  const [awaitingWordGap, setAwaitingWordGap] = useState(false);

  const templatesRef = useRef<LetterTemplate[]>([]);
  const holdLetterRef = useRef<string | null>(null);
  const holdSinceRef = useRef<number>(0);
  const lockedRef = useRef<string | null>(null); // lettre déjà confirmée, à ne reconfirmer qu'après relâchement
  const scoresRef = useRef<number[]>([]); // scores de similarité des lettres confirmées (pour la confiance finale)
  const noHandSinceRef = useRef<number | null>(null); // horodatage du début de l'absence de main courante

  useEffect(() => {
    loadTemplates().then(t => { templatesRef.current = t; });
  }, []);

  const refreshTemplates = useCallback(async () => {
    templatesRef.current = await loadTemplates();
  }, []);

  /** Pousse le mot en cours d'épellation dans la phrase (utilisé par le bouton "Espace" ET l'auto-détection de pause). */
  const commitCurrentWord = useCallback(() => {
    setSpelledWord(prevWord => {
      if (prevWord.trim().length === 0) return prevWord;
      setPhraseWords(prev => [...prev, prevWord]);
      return '';
    });
    lockedRef.current = null;
    holdLetterRef.current = null;
  }, []);

  /** À appeler à chaque frame reçue de SignCaptureWebView (vecteur ou null). */
  const processLandmarks = useCallback((points: { x: number; y: number; z?: number }[] | null) => {
    if (!points || templatesRef.current.length === 0) {
      setStatus(points ? 'searching' : 'no_hand');
      setCurrentLetter(null);
      holdLetterRef.current = null;
      lockedRef.current = null;

      // Auto-détection de fin de mot : uniquement quand la main a vraiment
      // disparu (pas dans le cas "templates pas encore chargés" où points existe).
      if (!points) {
        if (noHandSinceRef.current === null) {
          noHandSinceRef.current = Date.now();
        } else {
          const elapsed = Date.now() - noHandSinceRef.current;
          setAwaitingWordGap(elapsed < WORD_GAP_MS);
          if (elapsed >= WORD_GAP_MS) {
            commitCurrentWord();
            noHandSinceRef.current = null; // évite de repousser un mot vide en boucle tant que la main reste absente
            setAwaitingWordGap(false);
          }
        }
      }
      return;
    }

    // Une main est de nouveau détectée : on annule tout compte à rebours de fin de mot en cours.
    noHandSinceRef.current = null;
    setAwaitingWordGap(false);

    const vector = landmarksToVector(points);
    const match = matchLetter(vector, templatesRef.current);

    if (!match) {
      setStatus('searching');
      setCurrentLetter(null);
      holdLetterRef.current = null;
      lockedRef.current = null;
      return;
    }

    setCurrentLetter(match.letter);

    if (match.letter !== holdLetterRef.current) {
      holdLetterRef.current = match.letter;
      holdSinceRef.current = Date.now();
      setStatus('holding');
      return;
    }

    const heldFor = Date.now() - holdSinceRef.current;

    if (heldFor >= HOLD_MS && lockedRef.current !== match.letter) {
      // Confirmation de la lettre
      lockedRef.current = match.letter;
      scoresRef.current.push(match.score);
      setSpelledWord(prev => prev + match.letter);
      setStatus('confirmed');
    } else if (lockedRef.current !== match.letter) {
      setStatus('holding');
    }
  }, [commitCurrentWord]);

  /** Valide manuellement le mot en cours (espace) — reste disponible en repli si tu veux forcer la coupure sans attendre la pause. */
  const confirmWord = useCallback(() => {
    commitCurrentWord();
  }, [commitCurrentWord]);

  /** Formatte localement (sans IA) le texte final à partir des mots épelés. */
  const buildLocalText = useCallback((words: string[]): string => {
    const text = words.join(' ').trim();
    if (!text) return '';
    return text.charAt(0) + text.slice(1).toLowerCase();
  }, []);

  /** Texte de la phrase en cours, mis à jour en continu (mots validés + mot en train d'être épelé). */
  const liveText = buildLocalText(phraseWords) + (spelledWord ? (phraseWords.length ? ' ' : '') + spelledWord : '');

  /** Termine la phrase : formatte localement le résultat (fonctionne hors-ligne). */
  const finishPhrase = useCallback(() => {
    setPhraseWords(prevWords => {
      const words = spelledWord.trim() ? [...prevWords, spelledWord] : prevWords;
      const text = buildLocalText(words);
      const avgScore = scoresRef.current.length
        ? scoresRef.current.reduce((a, b) => a + b, 0) / scoresRef.current.length
        : 0.9;

      setResult({ texte: text, confiance: Math.round(avgScore * 100) / 100, gesteNom: 'Dactylologie' });
      setSpelledWord('');
      scoresRef.current = [];
      return [];
    });
    noHandSinceRef.current = null;
    setAwaitingWordGap(false);
  }, [spelledWord, buildLocalText]);

  /** Optionnel : reformule le texte reconnu via l'IA (translate-sign-to-text) pour une phrase plus naturelle. */
  const enhanceWithAI = useCallback(async () => {
    if (!result?.texte) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error: fnError } = await supabase.functions.invoke('translate-sign-to-text', {
        body: { sign: result.texte, userLevel: 'Intermédiaire' },
      });
      if (fnError) throw new Error(fnError.message);
      if (!data?.success) throw new Error(data?.error ?? 'Erreur IA');
      setResult(prev => (prev ? { ...prev, texte: data.text } : prev));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [result]);

  const reset = useCallback(() => {
    setSpelledWord('');
    setPhraseWords([]);
    setResult(null);
    setError(null);
    setCurrentLetter(null);
    setStatus('idle');
    setAwaitingWordGap(false);
    lockedRef.current = null;
    holdLetterRef.current = null;
    scoresRef.current = [];
    noHandSinceRef.current = null;
  }, []);

  return {
    status,
    currentLetter,
    spelledWord,
    phraseWords,
    liveText,
    awaitingWordGap,
    result,
    loading,
    error,
    processLandmarks,
    confirmWord,
    finishPhrase,
    enhanceWithAI,
    reset,
    refreshTemplates,
  };
};