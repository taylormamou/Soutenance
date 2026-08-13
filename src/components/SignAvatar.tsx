// src/components/SignAvatar.tsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getLetterImage } from 'src/utils/lsfAlphabet';
import { SignItem, countLetters } from 'src/utils/signSequence';

type Props = {
  sequence: SignItem[];
  size?: number;
  autoPlay?: boolean;
  letterDurationMs?: number;   // durée d'affichage d'une lettre
  wordGapMs?: number;          // pause entre deux mots
  onWordChange?: (word: string) => void;
  onComplete?: () => void;
};

export function SignAvatar({
  sequence,
  size = 140,
  autoPlay = true,
  letterDurationMs = 700,
  wordGapMs = 350,
  onWordChange,
  onComplete,
}: Props) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  const timerRef = useRef<any>(null);
  const fade = useRef(new Animated.Value(1)).current;
  const lastWordRef = useRef<string | null>(null);

  const totalLetters = countLetters(sequence);
  const current = sequence[index];

  const flash = useCallback(() => {
    fade.setValue(0.25);
    Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  }, [fade]);

  // Reset quand la séquence change (nouvelle traduction)
  useEffect(() => {
    setIndex(0);
    setPlaying(autoPlay);
    lastWordRef.current = null;
  }, [sequence]);

  // Notifie le changement de mot en cours
  useEffect(() => {
    if (!current) return;
    if (current.word !== lastWordRef.current) {
      lastWordRef.current = current.word;
      onWordChange?.(current.word);
    }
  }, [current, onWordChange]);

  // Avance automatique
  useEffect(() => {
    clearTimeout(timerRef.current);
    if (!playing || !current) return;

    const delay = current.type === 'wordGap' ? wordGapMs : letterDurationMs;
    timerRef.current = setTimeout(() => {
      if (index >= sequence.length - 1) {
        setPlaying(false);
        onComplete?.();
        return;
      }
      setIndex(i => i + 1);
      flash();
    }, delay);

    return () => clearTimeout(timerRef.current);
  }, [playing, index, sequence, current, letterDurationMs, wordGapMs, flash, onComplete]);

  const replay = () => {
    setIndex(0);
    lastWordRef.current = null;
    setPlaying(true);
  };

  const togglePlay = () => {
    if (index >= sequence.length - 1 && !playing) {
      replay();
    } else {
      setPlaying(p => !p);
    }
  };

  const lettersSignedSoFar = sequence.slice(0, index + 1).filter(s => s.type === 'letter').length;

  if (sequence.length === 0) return null;

  const isGap = current?.type === 'wordGap';
  const letterImg = current?.type === 'letter' ? getLetterImage(current.letter) : null;

  return (
    <View style={styles.wrap}>
      {/* Image / configuration manuelle actuelle */}
      <Animated.View style={[styles.imageBox, { width: size, height: size, opacity: fade }]}>
        {isGap ? (
          <View style={styles.gapDot} />
        ) : letterImg ? (
          <Image source={letterImg} style={{ width: size * 0.8, height: size * 0.8 }} resizeMode="contain" />
        ) : (
          <Text style={styles.fallbackLetter}>{current?.type === 'letter' ? current.letter : ''}</Text>
        )}
      </Animated.View>

      {/* Mot en cours avec progression lettre par lettre */}
      {current && (
        <Text style={styles.wordLabel}>
          {current.word.split('').map((l, i) => (
            <Text
              key={i}
              style={{
                color: current.type === 'letter' && i <= current.letterIndex ? '#818CF8' : 'rgba(255,255,255,0.25)',
                fontFamily: 'Sora_600SemiBold',
              }}
            >
              {l}
            </Text>
          ))}
        </Text>
      )}

      {/* Barre de progression globale */}
      <View style={styles.progressBar}>
        <View style={[styles.progressFill, { width: `${(lettersSignedSoFar / Math.max(totalLetters, 1)) * 100}%` }]} />
      </View>

      {/* Contrôles */}
      <View style={styles.controls}>
        <TouchableOpacity onPress={replay} style={styles.controlBtn}>
          <Ionicons name="play-back-outline" size={16} color="#818CF8" />
        </TouchableOpacity>
        <TouchableOpacity onPress={togglePlay} style={[styles.controlBtn, styles.controlBtnMain]}>
          <Ionicons name={playing ? 'pause' : 'play'} size={18} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10 },
  imageBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  fallbackLetter: { fontSize: 42, fontWeight: '700', color: '#818CF8' },
  gapDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.25)' },
  wordLabel: { fontSize: 18, letterSpacing: 2 },
  progressBar: { width: '80%', height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: '#6366F1', borderRadius: 2 },
  controls: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  controlBtn: {
    width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(99,102,241,0.12)', borderWidth: 1, borderColor: 'rgba(99,102,241,0.22)',
  },
  controlBtnMain: { backgroundColor: '#6366F1', borderColor: '#6366F1' },
});