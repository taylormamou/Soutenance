// src/components/SignAvatar.tsx
import React, { useEffect, useRef } from 'react';
import { View, Text, Animated, StyleSheet } from 'react-native';

interface SignAvatarProps {
  word: string;
  size?: number;
  animated?: boolean;
}

export function SignAvatar({ word, size = 120, animated = true }: SignAvatarProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (animated && word) {
      // Animation au changement de mot
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scaleAnim, {
            toValue: 1.2,
            duration: 150,
            useNativeDriver: true,
          }),
          Animated.timing(scaleAnim, {
            toValue: 1,
            duration: 150,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(rotateAnim, {
            toValue: 1,
            duration: 300,
            useNativeDriver: true,
          }),
          Animated.timing(rotateAnim, {
            toValue: 0,
            duration: 300,
            useNativeDriver: true,
          }),
        ]),
      ]).start();
    }
  }, [word, animated]);

  const getEmoji = (text: string): string => {
    const lower = text.toLowerCase();
    if (lower.includes('bonjour') || lower.includes('salut')) return '👋';
    if (lower.includes('merci')) return '🙏';
    if (lower.includes('amour') || lower.includes('aime')) return '❤️';
    if (lower.includes('oui')) return '👍';
    if (lower.includes('non')) return '👎';
    if (lower.includes('pardon') || lower.includes('desolé')) return '🤷';
    if (lower.includes('manger')) return '🍽️';
    if (lower.includes('boire')) return '🥤';
    if (lower.includes('dormir')) return '😴';
    return '🤟';
  };

  const getDescription = (text: string): string => {
    const lower = text.toLowerCase();
    if (lower.includes('bonjour')) return '👋 Main ouverte qui s\'agite';
    if (lower.includes('merci')) return '🙏 Main qui touche le menton';
    if (lower.includes('oui')) return '👍 Pouce levé qui hoche';
    if (lower.includes('non')) return '👎 Pouce baissé qui balance';
    if (lower.includes('amour')) return '❤️ Mains croisées sur le cœur';
    return '🤟 Main qui bouge devant la poitrine';
  };

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '15deg'],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          transform: [{ scale: scaleAnim }, { rotate: spin }],
        },
      ]}
    >
      <Text style={[styles.emoji, { fontSize: size * 0.5 }]}>{getEmoji(word)}</Text>
      <Text style={styles.hintText}>{getDescription(word)}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(99, 102, 241, 0.3)',
    padding: 16,
  },
  emoji: {
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  hintText: {
    marginTop: 8,
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
});