// src/features/mirror/TextToSignPanel.tsx
import React, { useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { supabase } from 'src/lib/supabase';
import { useAuth } from 'src/features/auth/authprovider';
import { statsService } from 'src/features/stats/statsService';
import { SignSequencePlayer } from 'src/components/SignSequencePlayer';
import { Avatar3DViewer, Avatar3DViewerHandle } from 'src/components/Avatar3DViewer';
import { buildPlaybackSequence, PlaybackItem } from 'src/utils/playbackSequence';
import { SIGN_VIDEO_INDEX } from 'src/utils/signVideoIndex';
import { AVATAR_MODEL_URL, AVATAR_GESTURE_URL } from 'src/utils/avatarAssets';

export function TextToSignPanel() {
  const { user } = useAuth();
  const [textInput, setTextInput] = useState('');
  const [translation, setTranslation] = useState('');
  const [sequence, setSequence] = useState<PlaybackItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [focused, setFocused] = useState(false);
  const [avatarReady, setAvatarReady] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const avatarRef = useRef<Avatar3DViewerHandle>(null);

  const handleTranslate = async () => {
    if (!textInput.trim()) {
      return Alert.alert('Champ vide', 'Écris un message à traduire.');
    }

    setIsProcessing(true);
    setTranslation('');
    setSequence([]);

    const originalText = textInput.trim();

    try {
      const { data, error } = await supabase.functions.invoke('translate-text-to-sign', {
        body: {
          text: originalText,
          userLevel: user?.niveauLSF ?? 'Débutant',
        },
      });

      if (error) throw new Error(error.message);
      if (!data?.success) throw new Error(data?.error ?? 'Erreur inconnue');

      const finalText = data.translatedText ?? originalText;
      setTranslation(finalText);
      setSequence(buildPlaybackSequence(finalText, SIGN_VIDEO_INDEX));

      // L'avatar 3D fait un geste d'accueil au moment où la traduction arrive
      avatarRef.current?.playGesture();

      if (user?.id) {
        statsService
          .incrementTranslation(user.id)
          .catch((e) => console.error('incrementTranslation', e));
      }

      setIsSpeaking(true);
      Speech.speak(originalText, {
        language: 'fr-FR',
        pitch: 1.0,
        rate: 0.88,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
      });
    } catch (e: any) {
      Alert.alert('Erreur de traduction', e.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Avatar 3D — présence visuelle, idle en boucle, geste au moment de la traduction */}
      <View style={styles.avatar3dBox}>
        <Avatar3DViewer
          ref={avatarRef}
          modelUrl={AVATAR_MODEL_URL}
          gestureUrl={AVATAR_GESTURE_URL}
          onReady={() => setAvatarReady(true)}
          onError={(msg) => setAvatarError(msg)}
        />
        {!avatarReady && !avatarError && (
          <View style={styles.avatar3dOverlay}>
            <ActivityIndicator color="#818CF8" size="small" />
          </View>
        )}
        {avatarError && (
          <View style={styles.avatar3dOverlay}>
            <Ionicons name="warning-outline" size={16} color="#F87171" />
            <Text style={styles.avatar3dErrorTxt}>{avatarError}</Text>
          </View>
        )}
      </View>

      <View style={[styles.inputCard, { borderColor: focused ? '#6366F1' : 'rgba(255,255,255,0.08)' }]}>
        <View style={styles.langBar}>
          <View style={styles.langChip}>
            <Text style={styles.langChipTxt}>Français</Text>
          </View>
          <Ionicons name="arrow-forward" size={12} color="rgba(240,238,255,0.4)" />
          <LinearGradient colors={['#6366F1', '#8B5CF6']} style={styles.langChip}>
            <Text style={[styles.langChipTxt, { color: '#fff' }]}>LSF</Text>
          </LinearGradient>
        </View>

        <TextInput
          style={styles.textarea}
          placeholder="Bonjour, comment vas-tu ?"
          placeholderTextColor="rgba(240,238,255,0.35)"
          multiline
          value={textInput}
          onChangeText={(t) => setTextInput(t.slice(0, 300))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          textAlignVertical="top"
        />

        <View style={styles.inputFoot}>
          <Text style={styles.charTxt}>{textInput.length}/300</Text>
          {textInput.length > 0 && (
            <TouchableOpacity onPress={() => setTextInput('')}>
              <Ionicons name="close-circle" size={18} color="rgba(240,238,255,0.4)" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <TouchableOpacity
        onPress={handleTranslate}
        disabled={isProcessing || !textInput.trim()}
        activeOpacity={0.85}
        style={[styles.mainBtnWrap, { opacity: isProcessing || !textInput.trim() ? 0.45 : 1 }]}
      >
        <LinearGradient
          colors={['#6366F1', '#7C3AED']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.mainBtn}
        >
          {isProcessing ? (
            <>
              <ActivityIndicator color="#fff" size="small" />
              <Text style={styles.mainBtnTxt}>Traduction...</Text>
            </>
          ) : (
            <>
              <Ionicons name="swap-horizontal-outline" size={19} color="#fff" />
              <Text style={styles.mainBtnTxt}>Traduire en LSF</Text>
              <View style={styles.aiBadge}>
                <Text style={styles.aiBadgeTxt}>AI</Text>
              </View>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>

      {translation ? (
        <View style={styles.resultCard}>
          <View style={styles.resultHead}>
            <Text style={styles.resultLabel}>Traduction LSF</Text>
            <TouchableOpacity
              onPress={() => {
                setIsSpeaking(true);
                Speech.speak(textInput.trim() || translation, {
                  language: 'fr-FR',
                  onDone: () => setIsSpeaking(false),
                });
              }}
              style={styles.speakBtn}
            >
              <Ionicons name="volume-medium-outline" size={16} color="#818CF8" />
            </TouchableOpacity>
          </View>
          <Text style={styles.resultTxt}>{translation}</Text>

          {sequence.length > 0 && (
            <View style={styles.glossRow}>
              {sequence.map((item, i) => (
                <View
                  key={`${item.word}-${i}`}
                  style={[styles.glossChip, item.type === 'video' && styles.glossChipVideo]}
                >
                  <Ionicons
                    name={item.type === 'video' ? 'videocam-outline' : 'text-outline'}
                    size={10}
                    color={item.type === 'video' ? '#4ADE80' : '#C7D2FE'}
                  />
                  <Text style={styles.glossTxt}>{item.word}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      ) : null}

      {sequence.length > 0 && (
        <View style={styles.avatarCard}>
          <Text style={styles.avatarLabel}>AVATAR LSF</Text>
          <SignSequencePlayer items={sequence} size={130} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  avatar3dBox: {
    height: 220,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: 14,
    position: 'relative',
  },
  avatar3dOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(13,12,26,0.4)',
  },
  avatar3dErrorTxt: { color: '#F87171', fontSize: 11, textAlign: 'center', paddingHorizontal: 16 },
  inputCard: {
    borderWidth: 1, borderRadius: 20, padding: 16, marginBottom: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  langBar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  langChip: {
    borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4,
    backgroundColor: 'rgba(148,163,184,0.12)',
  },
  langChipTxt: { fontSize: 11, fontWeight: '600', color: 'rgba(240,238,255,0.6)' },
  textarea: { fontSize: 16, minHeight: 100, lineHeight: 24, color: '#F0EEFF' },
  inputFoot: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginTop: 10,
  },
  charTxt: { fontSize: 11, color: 'rgba(240,238,255,0.4)' },
  mainBtnWrap: { marginBottom: 14 },
  mainBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, paddingVertical: 16, borderRadius: 16,
  },
  mainBtnTxt: { fontSize: 16, color: '#fff', fontWeight: '600' },
  aiBadge: {
    backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 6,
    paddingHorizontal: 7, paddingVertical: 2,
  },
  aiBadgeTxt: { fontSize: 10, color: '#fff', fontWeight: '600' },
  resultCard: {
    borderWidth: 1, borderColor: 'rgba(99,102,241,0.28)',
    backgroundColor: 'rgba(99,102,241,0.1)', borderRadius: 18,
    padding: 16, marginBottom: 14,
  },
  resultHead: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 10,
  },
  resultLabel: { fontSize: 12, fontWeight: '700', color: '#818CF8' },
  speakBtn: {
    width: 30, height: 30, borderRadius: 9, alignItems: 'center',
    justifyContent: 'center', backgroundColor: 'rgba(99,102,241,0.12)',
  },
  resultTxt: { fontSize: 18, color: '#E0E7FF', lineHeight: 28 },
  glossRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  glossChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(99,102,241,0.25)', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 4,
  },
  glossChipVideo: { backgroundColor: 'rgba(74,222,128,0.18)' },
  glossTxt: { fontSize: 12, fontWeight: '600', color: '#C7D2FE' },
  avatarCard: {
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 20,
    padding: 20, alignItems: 'center',
  },
  avatarLabel: {
    fontSize: 10, letterSpacing: 1.2, color: 'rgba(240,238,255,0.4)',
    marginBottom: 12, fontWeight: '600',
  },
});