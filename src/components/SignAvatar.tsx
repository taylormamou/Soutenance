// src/components/SignAvatar.tsx
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Image, StyleSheet, Animated } from 'react-native';
import type { SignItem } from 'src/utils/signSequence';
import { getLetterImage } from 'src/utils/lsfAlphabet';

type Props = {
  sequence: SignItem[];
  size?: number;
  /** durée d'affichage d'un signe / d'une lettre (ms) */
  itemDuration?: number;
};

export function SignAvatar({
  sequence = [],
  size = 130,
  itemDuration = 900,
}: Props) {
  const [index, setIndex] = useState(0);
  const opacity = useRef(new Animated.Value(1)).current;
  const scale = useRef(new Animated.Value(1)).current;

  const current = sequence[index] ?? null;

  const flash = useCallback(() => {
    opacity.setValue(0.3);
    scale.setValue(0.92);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 6, useNativeDriver: true }),
    ]).start();
  }, [opacity, scale]);

  // Reset quand une nouvelle séquence arrive
  useEffect(() => {
    setIndex(0);
    if (sequence.length > 0) flash();
  }, [sequence, flash]);

  // Enchaînement automatique (avance plus vite sur les pauses entre mots)
  useEffect(() => {
    if (!sequence.length) return;
    const current = sequence[index];
    const delay = current?.type === 'wordGap' ? Math.min(400, itemDuration) : itemDuration;

    const timer = setTimeout(() => {
      setIndex((i) => {
        const next = i + 1;
        if (next >= sequence.length) return i; // reste sur le dernier
        flash();
        return next;
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [index, sequence, itemDuration, flash]);

  if (!sequence.length || !current) {
    return (
      <View style={[styles.box, { width: size, height: size }]}>
        <Text style={styles.placeholder}>🤟</Text>
        <Text style={styles.hint}>En attente…</Text>
      </View>
    );
  }

  const isLetter = current.type === 'letter';
  const letterImg = isLetter ? getLetterImage(current.letter) : null;
  const displayWord = current.word;

  return (
    <View style={styles.wrap}>
      <Animated.View
        style={[
          styles.box,
          {
            width: size,
            height: size,
            opacity,
            transform: [{ scale }],
            borderColor: isLetter ? 'rgba(236,72,153,0.45)' : 'rgba(99,102,241,0.55)',
          },
        ]}
      >
        {isLetter ? (
          letterImg ? (
            <Image
              source={letterImg}
              style={{ width: size * 0.65, height: size * 0.65 }}
              resizeMode="contain"
            />
          ) : (
            <Text style={[styles.main, { fontSize: size * 0.42 }]}>
              {current.letter.toUpperCase()}
            </Text>
          )
        ) : (
          <Text style={[styles.main, { fontSize: size * 0.18 }]}>🤟</Text>
        )}

        <Text
          style={[styles.label, { fontSize: isLetter ? 14 : Math.min(18, size * 0.14) }]}
          numberOfLines={2}
        >
          {displayWord}
        </Text>
        <Text style={styles.type}>{isLetter ? 'Dactylologie' : 'Pause'}</Text>
      </Animated.View>

      <Text style={styles.progress}>
        {index + 1} / {sequence.length}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10 },
  box: {
    borderRadius: 24,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  main: { color: '#E0E7FF', fontWeight: '800', marginBottom: 6 },
  label: {
    color: '#C7D2FE',
    fontWeight: '700',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  type: {
    marginTop: 6,
    fontSize: 10,
    color: 'rgba(240,238,255,0.4)',
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  placeholder: { fontSize: 40 },
  hint: { marginTop: 8, fontSize: 12, color: 'rgba(240,238,255,0.35)' },
  progress: { fontSize: 12, color: 'rgba(240,238,255,0.45)', fontWeight: '600' },
});