// src/components/SignSequencePlayer.tsx
//
// ⚠️ Utilise `expo-video` (déjà présent dans le projet pour VideoFeedScreen).
// Vérifie que `useVideoPlayer` / `VideoView` correspondent à la version
// installée — l'API a un peu bougé entre versions d'expo-video.

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { SignAvatar } from './SignAvatar';
import { PlaybackItem } from 'src/utils/playbackSequence';

type Props = {
  items: PlaybackItem[];
  size?: number;
  onComplete?: () => void;
};

// Sous-composant dédié pour le segment vidéo (respecte les Rules of Hooks :
// un nouveau composant par segment, plutôt qu'un hook conditionnel dans le parent)
function VideoSegment({ url, onEnd }: { url: string; onEnd: () => void }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = false;
    p.play();
  });

  useEffect(() => {
    const sub = player.addListener('playToEnd', onEnd);
    // Filet de sécurité : si l'évènement ne se déclenche pas (variations d'API),
    // on force l'avancement après 4s max.
    const fallback = setTimeout(onEnd, 4000);
    return () => {
      sub?.remove?.();
      clearTimeout(fallback);
    };
  }, [player, onEnd]);

  return (
    <VideoView
      player={player}
      style={styles.video}
      contentFit="contain"
      nativeControls={false}
    />
  );
}

export function SignSequencePlayer({ items, size = 130, onComplete }: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => setIndex(0), [items]);

  const advance = useCallback(() => {
    setIndex((i) => {
      if (i >= items.length - 1) {
        onComplete?.();
        return i;
      }
      return i + 1;
    });
  }, [items.length, onComplete]);

  if (items.length === 0) return null;
  const current = items[index];

  return (
    <View style={styles.wrap}>
      <View style={styles.progressRow}>
        {items.map((it, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i === index && styles.dotActive,
              i < index && styles.dotDone,
            ]}
          />
        ))}
      </View>

      <Text style={styles.wordLabel}>{current.word}</Text>

      {current.type === 'video' ? (
        <VideoSegment key={`${index}-${current.url}`} url={current.url} onEnd={advance} />
      ) : (
        <SignAvatar
          key={`${index}-${current.word}`}
          sequence={current.sequence}
          size={size}
          autoPlay
          onComplete={advance}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10, width: '100%' },
  progressRow: { flexDirection: 'row', gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.15)' },
  dotActive: { backgroundColor: '#6366F1', width: 16 },
  dotDone: { backgroundColor: 'rgba(99,102,241,0.4)' },
  wordLabel: { fontSize: 13, color: 'rgba(240,238,255,0.5)', fontWeight: '600', letterSpacing: 1 },
  video: { width: 220, height: 220, borderRadius: 16, backgroundColor: '#000' },
});