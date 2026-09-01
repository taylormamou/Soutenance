// app/(app)/mirror/index.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, Animated, KeyboardAvoidingView, Platform, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  useFonts, Sora_300Light, Sora_400Regular,
  Sora_600SemiBold, Sora_800ExtraBold,
} from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useAuth } from 'src/features/auth/authprovider';
import * as Speech from 'expo-speech';
import { SignRecognitionProvider } from 'src/features/Sign-Recognition/Signrecognitionprovider';
import { TextToSignPanel } from 'src/features/mirror/TextToSignPanel';
import { SignToTextPanel } from 'src/features/mirror/SignToTextPanel';

const { width: SW } = Dimensions.get('window');
type Mode = 'text-to-sign' | 'sign-to-text';

// ── Pill animée ───────────────────────────────────────────────────────────────
function ModePill({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }) {
  const slide = useRef(new Animated.Value(mode === 'text-to-sign' ? 0 : 1)).current;
  useEffect(() => {
    Animated.spring(slide, {
      toValue: mode === 'text-to-sign' ? 0 : 1,
      useNativeDriver: false, friction: 8, tension: 80,
    }).start();
  }, [mode]);
  const pillLeft = slide.interpolate({ inputRange: [0, 1], outputRange: [3, (SW - 40) / 2 + 3] });
  const pillW    = (SW - 40) / 2 - 6;

  return (
    <View style={mp.wrap}>
      <Animated.View style={[mp.pill, { left: pillLeft, width: pillW }]} />
      {(['text-to-sign', 'sign-to-text'] as Mode[]).map((m) => (
        <TouchableOpacity key={m} style={mp.tab} onPress={() => onChange(m)} activeOpacity={0.75}>
          <Ionicons
            name={m === 'text-to-sign' ? 'text-outline' : 'hand-left-outline'}
            size={14}
            color={mode === m ? '#fff' : 'rgba(255,255,255,0.4)'}
          />
          <Text style={[mp.label, { color: mode === m ? '#fff' : 'rgba(255,255,255,0.4)' }]}>
            {m === 'text-to-sign' ? 'Texte → Signes' : 'Signes → Texte'}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
const mp = StyleSheet.create({
  wrap:  { flexDirection: 'row', marginHorizontal: 20, height: 48, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginBottom: 22, position: 'relative' },
  pill:  { position: 'absolute', top: 3, height: 42, borderRadius: 11, backgroundColor: 'rgba(99,102,241,0.9)' },
  tab:   { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, zIndex: 1 },
  label: { fontFamily: 'Sora_600SemiBold', fontSize: 13 },
});

// ── Écran principal ───────────────────────────────────────────────────────────
export default function MirrorScreen() {
  const { isDark } = useTheme();
  const { user }    = useAuth();

  const [mode, setMode] = useState<Mode>('text-to-sign');

  const fadeIn  = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(24)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn,  { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.spring(slideUp, { toValue: 0, friction: 9,   useNativeDriver: true }),
    ]).start();
  }, []);

  const switchMode = (m: Mode) => {
    setMode(m);
    Speech.stop();
  };

  if (!fontsLoaded) return null;

  const BG      = isDark ? '#0D0C1A' : '#F0EEFF';
  const textCol = isDark ? '#F0EEFF' : '#1E1B4B';
  const subCol  = isDark ? 'rgba(240,238,255,0.4)' : 'rgba(30,27,75,0.45)';

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      {/* Orbes de fond */}
      <View style={[s.orb, s.o1, { opacity: isDark ? 0.18 : 0.12 }]} />
      <View style={[s.orb, s.o2, { opacity: isDark ? 0.12 : 0.08 }]} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <Animated.View style={[{ flex: 1 }, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}>

          {/* ── Header ── */}
          <View style={s.header}>
            <View>
              <Text style={[s.title, { color: textCol }]}>Miroir</Text>
              <Text style={[s.sub, { color: subCol }]}>Traducteur LSF</Text>
            </View>
            <View style={s.levelChip}>
              <View style={s.levelDot} />
              <Text style={s.levelTxt}>{user?.niveauLSF ?? 'débutant'}</Text>
            </View>
          </View>

          {/* ── Toggle ── */}
          <ModePill mode={mode} onChange={switchMode} />

          {/* ── Contenu scrollable ── */}
          <SignRecognitionProvider>
            <ScrollView
              contentContainerStyle={s.scroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {mode === 'text-to-sign' ? <TextToSignPanel /> : <SignToTextPanel />}
            </ScrollView>
          </SignRecognitionProvider>

        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  orb: { position: 'absolute', borderRadius: 999 },
  o1:  { width: 300, height: 300, top: -100, right: -80, backgroundColor: '#6366F1' },
  o2:  { width: 220, height: 220, bottom: 60, left: -70, backgroundColor: '#EC4899' },

  header:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 52, paddingBottom: 18 },
  title:      { fontFamily: 'Sora_800ExtraBold', fontSize: 30, letterSpacing: -0.8 },
  sub:        { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 2 },
  levelChip:  { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(99,102,241,0.12)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  levelDot:   { width: 6, height: 6, borderRadius: 3, backgroundColor: '#818CF8' },
  levelTxt:   { fontFamily: 'Sora_600SemiBold', fontSize: 11, color: '#818CF8', textTransform: 'capitalize' },

  scroll: { paddingHorizontal: 20, paddingBottom: 110 },
});