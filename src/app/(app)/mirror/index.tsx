// // app/(app)/mirror/index.tsx
import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ScrollView, ActivityIndicator, Animated,
  KeyboardAvoidingView, Platform, Dimensions,
} from 'react-native';
import { CameraView, useCameraPermissions, CameraType } from 'expo-camera';
import LottieView from 'lottie-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  useFonts, Sora_300Light, Sora_400Regular,
  Sora_600SemiBold, Sora_800ExtraBold,
} from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useAuth } from 'src/features/auth/authprovider';
import * as Speech from 'expo-speech';
import { getLottieAnimation } from 'src/utils/getLottieAnimation';
import { supabase } from 'src/lib/supabase';
import { SignAvatar } from 'src/components/SignAvatar';
import { statsService } from 'src/features/stats/statsService';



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
  const { isDark }    = useTheme();
  const { user }      = useAuth();

  const [mode,             setMode]             = useState<Mode>('text-to-sign');
  const [textInput,        setTextInput]        = useState('');
  const [translation,      setTranslation]      = useState('');
  const [isProcessing,     setIsProcessing]     = useState(false);
  const [currentAnimation, setCurrentAnimation] = useState<any>(null);
  const [isRecording,      setIsRecording]      = useState(false);
  const [isSpeaking,       setIsSpeaking]       = useState(false);
  const [focused,          setFocused]          = useState(false);
  const [facing,           setFacing]           = useState<CameraType>('front');
  const [recordSec,        setRecordSec]        = useState(0);

  const [permission, requestPermission] = useCameraPermissions();
  const avatarRef = useRef<LottieView>(null);
  const timerRef  = useRef<any>(null);

  const fadeIn    = useRef(new Animated.Value(0)).current;
  const slideUp   = useRef(new Animated.Value(24)).current;
  const recRing   = useRef(new Animated.Value(1)).current;
  const resultFade= useRef(new Animated.Value(0)).current;
  const resultY   = useRef(new Animated.Value(16)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn,  { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.spring(slideUp, { toValue: 0, friction: 9,   useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (isRecording) {
      setRecordSec(0);
      timerRef.current = setInterval(() => setRecordSec(s => s + 1), 1000);
      Animated.loop(Animated.sequence([
        Animated.timing(recRing, { toValue: 1.1, duration: 750, useNativeDriver: true }),
        Animated.timing(recRing, { toValue: 1,   duration: 750, useNativeDriver: true }),
      ])).start();
    } else {
      clearInterval(timerRef.current);
      setRecordSec(0);
      recRing.setValue(1);
    }
    return () => clearInterval(timerRef.current);
  }, [isRecording]);

  const animateResult = () => {
    resultFade.setValue(0);
    resultY.setValue(16);
    Animated.parallel([
      Animated.timing(resultFade, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.spring(resultY,    { toValue: 0, friction: 8,   useNativeDriver: true }),
    ]).start();
  };

  // ── Appel Edge Function ────────────────────────────────────────────────────
  const callFn = async (name: string, body: object) => {
    const { data, error } = await supabase.functions.invoke(name, { body });
    if (error) throw new Error(error.message);
    if (!data?.success) throw new Error(data?.error ?? 'Erreur inconnue');
    return data;
  };

  // ── Texte → Signes ─────────────────────────────────────────────────────────
  const handleTextToSign = async () => {
    if (!textInput.trim()) return Alert.alert('Champ vide', 'Écris un message à traduire.');
    setIsProcessing(true);
    setTranslation('');
    setCurrentAnimation(null);
    try {
      const data = await callFn('translate-text-to-sign', {
        text: textInput.trim(),
        userLevel: user?.niveauLSF ?? 'Débutant',
      });
      setTranslation(data.translatedText);
      animateResult();
  
      // ── Compteur activité
      if (user?.id) {
        try {
          await statsService.incrementTranslation(user.id);
          console.log('✅ Traduction comptabilisée');
        } catch (e) {
          console.error('❌ incrementTranslation', e);
        }
      }
  
      const anim = getLottieAnimation(data.animationHint ?? data.translatedText);
      setCurrentAnimation(anim);
      setTimeout(() => { avatarRef.current?.reset(); avatarRef.current?.play(); }, 200);
  
      setIsSpeaking(true);
      Speech.speak(data.translatedText, {
        language: 'fr-FR', pitch: 1.0, rate: 0.88,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
      });
    } catch (e: any) {
      Alert.alert('Erreur de traduction', e.message);
    } finally {
      setIsProcessing(false);
    }
  };




  const cameraRef        = useRef<CameraView>(null);
  const detectedSignRef  = useRef<string | null>(null);

 
// // ── 2. Capture d'image + appel detect-object ────────────────
// const captureAndDetect = async (): Promise<string | null> => {
//   if (!cameraRef.current) return null;
 
//   try {
//     // Prendre une photo depuis la caméra
//     const photo = await cameraRef.current.takePictureAsync({
//       base64: true,
//       quality: 0.5,       // on n'a pas besoin de haute qualité pour YOLO
//       skipProcessing: true,
//     });
 
//     if (!photo?.base64) return null;
 
//     // Envoyer à la Edge Function detect-object (qui appelle YOLO)
//     const { data, error } = await supabase.functions.invoke('detect-object', {
//       body: { image_base64: photo.base64 },
//     });
 
//     if (error || !data?.success) return null;
 
//     // Retourner le signe le plus confiant détecté
//     const detections: Array<{ label: string; confidence: number }> =
//       data.detections ?? [];
 
//     if (detections.length === 0) return null;
 
//     // Prendre la détection avec la plus haute confiance
//     const best = detections.reduce((a, b) =>
//       a.confidence > b.confidence ? a : b
//     );
 
//     return best.label;
//   } catch (e) {
//     console.warn('[captureAndDetect]', e);
//     return null;
//   }
// };

const [manualSign, setManualSign] = useState('');
const manualSignRef = useRef('');
 
 
const captureAndDetect = async (): Promise<string | null> => {
  console.log('📝 manualSignRef:', manualSignRef.current);
  return manualSignRef.current.trim() || null;
};

// ── 3. handleSignToText corrigé ──────────────────────────────
const handleSignToText = async () => {
  if (!permission?.granted) {
    const { granted } = await requestPermission();
    if (!granted) return Alert.alert('Permission refusée', 'La caméra est nécessaire.');
  }
 
  // ── ARRÊT de l'enregistrement ──────────────────────────────
  if (isRecording) {
    setIsRecording(false);
    setIsProcessing(true);
    setTranslation('');
 
    try {
      // 1. Capturer une image et détecter le signe avec YOLO
      const detectedSign = await captureAndDetect();

      
console.log('🔍 Signe détecté par YOLO:', detectedSign);
 
      if (!detectedSign) {
        // Aucun signe détecté → on avertit l'utilisateur
        Alert.alert(
          'Aucun signe détecté',
          'Assure-toi que tes mains sont bien visibles dans le cadre et réessaie.',
          [{ text: 'OK' }]
        );
        return;
      }
 
      // Garder en mémoire pour l'afficher si besoin
      detectedSignRef.current = detectedSign;
 
      // 2. Envoyer le signe détecté à l'IA pour la traduction
      const data = await callFn('translate-sign-to-text', {
        sign: detectedSign,              // ← le vrai signe détecté par YOLO
        userLevel: user?.niveauLSF ?? 'Débutant',
      });
 
      setTranslation(data.text);
      animateResult();
 
      if (user?.id) {
        try {
          await statsService.incrementTranslation(user.id);
          console.log('✅ Traduction comptabilisée');
        } catch (e) {
          console.error('❌ incrementTranslation', e);
        }
      }

      // 3. Lire le résultat à voix haute
      setIsSpeaking(true);
      Speech.speak(data.text, {
        language: 'fr-FR',
        pitch: 1.0,
        rate: 0.9,
        onDone: () => setIsSpeaking(false),
        onStopped: () => setIsSpeaking(false),
      });
 
    } catch (e: any) {
      Alert.alert('Erreur de reconnaissance', e.message);
    } finally {
      setIsProcessing(false);
    }
 
  // ── DÉBUT de l'enregistrement ──────────────────────────────
  } else {
    detectedSignRef.current = null;
    setIsRecording(true);
    setTranslation('');
  }
};
 
 
  const switchMode = (m: Mode) => {
    setMode(m); setTranslation(''); setCurrentAnimation(null);
    setIsRecording(false); setTextInput('');
    setManualSign('');
    Speech.stop(); setIsSpeaking(false);
    resultFade.setValue(0); resultY.setValue(16);
  };

  const fmt = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  if (!fontsLoaded) return null;

  // ── Couleurs ───────────────────────────────────────────────────────────────
  const BG        = isDark ? '#0D0C1A' : '#F0EEFF';
  const cardBg    = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.85)';
  const cardBord  = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(99,102,241,0.15)';
  const textCol   = isDark ? '#F0EEFF' : '#1E1B4B';
  const subCol    = isDark ? 'rgba(240,238,255,0.4)' : 'rgba(30,27,75,0.45)';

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
            <View style={s.headerRight}>
              {isSpeaking && (
                <TouchableOpacity
                  onPress={() => { Speech.stop(); setIsSpeaking(false); }}
                  style={s.stopBtn}
                >
                  <Ionicons name="stop-circle" size={15} color="#EF4444" />
                  <Text style={s.stopBtnTxt}>Stop</Text>
                </TouchableOpacity>
              )}
              <View style={s.levelChip}>
                <View style={s.levelDot} />
                <Text style={s.levelTxt}>{user?.niveauLSF ?? 'débutant'}</Text>
              </View>
            </View>
          </View>

          {/* ── Toggle ── */}
          <ModePill mode={mode} onChange={switchMode} />

          {/* ── Contenu scrollable ── */}
          <ScrollView
            contentContainerStyle={s.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >

            {mode === 'text-to-sign' ? (
              /* ════ TEXTE → SIGNES ════ */
              <>
                {/* Saisie */}
                <View style={[s.inputCard, { backgroundColor: cardBg, borderColor: focused ? '#6366F1' : cardBord }]}>
                  {/* Barre de langue */}
                  <View style={s.langBar}>
                    <View style={[s.langChip, { backgroundColor: 'rgba(148,163,184,0.12)' }]}>
                      <Text style={[s.langTxt, { color: subCol }]}>Français</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={12} color={subCol} />
                    <LinearGradient colors={['#6366F1', '#8B5CF6']} style={s.langChip}>
                      <Text style={[s.langTxt, { color: '#fff' }]}>LSF</Text>
                    </LinearGradient>
                  </View>

                  <TextInput
                    style={[s.textarea, { color: textCol }]}
                    placeholder="Bonjour, comment vas-tu ?"
                    placeholderTextColor={subCol}
                    multiline
                    value={textInput}
                    onChangeText={t => setTextInput(t.slice(0, 300))}
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    textAlignVertical="top"
                  />

                  <View style={s.inputFoot}>
                    <View style={s.charBarWrap}>
                      <View style={[s.charBar, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)' }]}>
                        <View style={[s.charFill, {
                          width: `${(textInput.length / 300) * 100}%` as any,
                          backgroundColor: textInput.length > 260 ? '#EF4444' : '#6366F1',
                        }]} />
                      </View>
                      <Text style={[s.charTxt, { color: subCol }]}>{textInput.length}/300</Text>
                    </View>
                    {textInput.length > 0 && (
                      <TouchableOpacity onPress={() => setTextInput('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                        <Ionicons name="close-circle" size={18} color={subCol} />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* Bouton traduire */}
                <TouchableOpacity
                  onPress={handleTextToSign}
                  disabled={isProcessing || !textInput.trim()}
                  activeOpacity={0.85}
                  style={[s.mainBtnWrap, { opacity: isProcessing || !textInput.trim() ? 0.45 : 1 }]}
                >
                  <LinearGradient
                    colors={['#6366F1', '#7C3AED']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={s.mainBtn}
                  >
                    {isProcessing ? (
                      <><ActivityIndicator color="#fff" size="small" /><Text style={s.mainBtnTxt}>Traduction...</Text></>
                    ) : (
                      <>
                        <Ionicons name="swap-horizontal-outline" size={19} color="#fff" />
                        <Text style={s.mainBtnTxt}>Traduire en LSF</Text>
                        <View style={s.aiBadge}><Text style={s.aiBadgeTxt}>AI</Text></View>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>

                {/* Résultat traduction */}
                {translation ? (
                  <Animated.View style={{ opacity: resultFade, transform: [{ translateY: resultY }] }}>
                    <View style={[s.resultCard, { backgroundColor: isDark ? 'rgba(99,102,241,0.10)' : 'rgba(99,102,241,0.07)', borderColor: 'rgba(99,102,241,0.28)' }]}>
                      <View style={s.resultHead}>
                        <View style={[s.resultIcon, { backgroundColor: 'rgba(99,102,241,0.15)' }]}>
                          <Ionicons name="hand-left-outline" size={14} color="#818CF8" />
                        </View>
                        <Text style={[s.resultLabel, { color: '#818CF8' }]}>Traduction LSF</Text>
                        <TouchableOpacity
                          onPress={() => { Speech.speak(translation, { language: 'fr-FR' }); setIsSpeaking(true); }}
                          style={[s.speakBtn, { backgroundColor: 'rgba(99,102,241,0.12)' }]}
                        >
                          <Ionicons name="volume-medium-outline" size={16} color="#818CF8" />
                        </TouchableOpacity>
                      </View>
                      <Text style={[s.resultTxt, { color: isDark ? '#E0E7FF' : '#312E81' }]}>{translation}</Text>
                    </View>
                  </Animated.View>
                ) : null}

                {/* Avatar Lottie */}
                {currentAnimation ? (
                  <Animated.View style={{ opacity: resultFade }}>
                    <View style={[s.lottieCard, { backgroundColor: cardBg, borderColor: cardBord }]}>
                      <Text style={[s.lottieLabel, { color: subCol }]}>AVATAR LSF</Text>
                      {/* <LottieView
                        ref={avatarRef}
                        source={currentAnimation}
                        style={s.lottie}
                        autoPlay={false}
                        loop={false}
                      /> */}
                      <SignAvatar 
                        word={translation || textInput || 'signe'} 
                         size={100} 
                         animated={!!(translation || textInput)}
                       />
                      <TouchableOpacity
                        onPress={() => { avatarRef.current?.reset(); avatarRef.current?.play(); }}
                        style={[s.replayBtn, { backgroundColor: 'rgba(99,102,241,0.10)', borderColor: 'rgba(99,102,241,0.22)' }]}
                      >
                        <Ionicons name="play-circle-outline" size={16} color="#818CF8" />
                        <Text style={[s.replayTxt, { color: '#818CF8' }]}>Rejouer</Text>
                      </TouchableOpacity>
                    </View>
                  </Animated.View>
                ) : null}
              </>

            ) : (
              /* ════ SIGNES → TEXTE ════ */
              <>
                {/* Bloc caméra */}
                <View style={[s.camBox, {
                  borderColor: isRecording ? 'rgba(239,68,68,0.7)' : cardBord,
                  borderWidth: isRecording ? 2 : 1.5,
                }]}>
                  {permission?.granted ? (
                    <>
                      {/* <CameraView style={StyleSheet.absoluteFill} facing={facing} /> */}
                      <CameraView ref={cameraRef} style={StyleSheet.absoluteFill} facing={facing} />

                      {/* Coins scan pendant l'enregistrement */}
                      {isRecording && (
  <>
    {[s.cTL, s.cTR, s.cBL, s.cBR].map((cs, i) => (
      <View key={i} style={[s.scanC, cs]} />
    ))}

    {/* Timer */}
    <View style={s.recBar}>
      <Animated.View style={[s.recDotAnim, { transform: [{ scale: recRing }] }]} />
      <Text style={s.recTime}>{fmt(recordSec)}</Text>
    </View>

    {/* Champ signe */}
    <View style={s.signInputBox}>
      <Ionicons name="hand-left-outline" size={14} color="rgba(255,255,255,0.7)" />
      <TextInput
        placeholder="Signe effectué (ex: bonjour)"
        placeholderTextColor="rgba(255,255,255,0.35)"
        value={manualSign}
        onChangeText={(text) => {
          setManualSign(text);
          manualSignRef.current = text;
        }}
        style={s.signInput}
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  </>
)}

                      {/* Bouton flip caméra */}
                      <TouchableOpacity
                        onPress={() => setFacing(f => f === 'front' ? 'back' : 'front')}
                        style={s.flipBtn}
                      >
                        <Ionicons name="camera-reverse-outline" size={20} color="#fff" />
                      </TouchableOpacity>

                      {/* Hint bas de caméra */}
                      {!isRecording && (
                        <View style={s.camHint}>
                          <Ionicons name="hand-left-outline" size={14} color="rgba(255,255,255,0.75)" />
                          <Text style={s.camHintTxt}>Place tes mains dans le cadre</Text>
                        </View>
                      )}
                    </>
                  ) : (
                    <TouchableOpacity style={s.permBox} onPress={requestPermission} activeOpacity={0.8}>
                      <View style={s.permIcon}>
                        <Ionicons name="camera-outline" size={30} color="rgba(255,255,255,0.55)" />
                      </View>
                      <Text style={s.permTxt}>Activer la caméra</Text>
                      <Text style={s.permSub}>Appuie pour autoriser</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Bouton enregistrement */}
                <Animated.View style={{ transform: [{ scale: recRing }] }}>
                  <TouchableOpacity
                    onPress={handleSignToText}
                    disabled={isProcessing}
                    activeOpacity={0.85}
                    style={[s.mainBtnWrap, { opacity: isProcessing ? 0.55 : 1 }]}
                  >
                    <LinearGradient
                      colors={isRecording ? ['#EF4444', '#DC2626'] : ['#EC4899', '#BE185D']}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={s.mainBtn}
                    >
                      {isProcessing ? (
                        <><ActivityIndicator color="#fff" size="small" /><Text style={s.mainBtnTxt}>Analyse...</Text></>
                      ) : (
                        <>
                          <Ionicons name={isRecording ? 'stop-circle-outline' : 'radio-button-on-outline'} size={20} color="#fff" />
                          <Text style={s.mainBtnTxt}>
                            {isRecording ? `Arrêter · ${fmt(recordSec)}` : 'Commencer à signer'}
                          </Text>
                        </>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>

                {/* Banner simulation */}
                {!isRecording && !translation && !isProcessing && (
                  <View style={[s.simBox, { backgroundColor: isDark ? 'rgba(99,102,241,0.07)' : 'rgba(99,102,241,0.05)', borderColor: 'rgba(99,102,241,0.18)' }]}>
                    <Ionicons name="flask-outline" size={13} color="#818CF8" />
                    <Text style={[s.simTxt, { color: '#818CF8' }]}>
                      Mode simulation · MediaPipe sera intégré prochainement
                    </Text>
                  </View>
                )}

                {/* Résultat reconnaissance */}
                {translation ? (
                  <Animated.View style={{ opacity: resultFade, transform: [{ translateY: resultY }] }}>
                    <View style={[s.resultCard, { backgroundColor: isDark ? 'rgba(236,72,153,0.09)' : 'rgba(236,72,153,0.06)', borderColor: 'rgba(236,72,153,0.28)' }]}>
                      <View style={s.resultHead}>
                        <View style={[s.resultIcon, { backgroundColor: 'rgba(236,72,153,0.15)' }]}>
                          <Ionicons name="text-outline" size={14} color="#F472B6" />
                        </View>
                        <Text style={[s.resultLabel, { color: '#F472B6' }]}>Texte reconnu</Text>
                        <TouchableOpacity
                          onPress={() => { Speech.speak(translation, { language: 'fr-FR' }); setIsSpeaking(true); }}
                          style={[s.speakBtn, { backgroundColor: 'rgba(236,72,153,0.12)' }]}
                        >
                          <Ionicons name="volume-medium-outline" size={16} color="#F472B6" />
                        </TouchableOpacity>
                      </View>
                      <Text style={[s.resultTxt, { color: isDark ? '#FCE7F3' : '#831843' }]}>{translation}</Text>
                    </View>
                  </Animated.View>
                ) : null}
              </>
            )}

          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  // Orbes
  orb: { position: 'absolute', borderRadius: 999 },
  o1:  { width: 300, height: 300, top: -100, right: -80, backgroundColor: '#6366F1' },
  o2:  { width: 220, height: 220, bottom: 60, left: -70, backgroundColor: '#EC4899' },

  // Header
  header:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 52, paddingBottom: 18 },
  title:      { fontFamily: 'Sora_800ExtraBold', fontSize: 30, letterSpacing: -0.8 },
  sub:        { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 2 },
  headerRight:{ flexDirection: 'row', alignItems: 'center', gap: 8 },
  stopBtn:    { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(239,68,68,0.12)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.25)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  stopBtnTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 12, color: '#EF4444' },
  levelChip:  { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(99,102,241,0.12)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  levelDot:   { width: 6, height: 6, borderRadius: 3, backgroundColor: '#818CF8' },
  levelTxt:   { fontFamily: 'Sora_600SemiBold', fontSize: 11, color: '#818CF8', textTransform: 'capitalize' },

  scroll: { paddingHorizontal: 20, paddingBottom: 110 },

  // Saisie
  inputCard:  { borderWidth: 1, borderRadius: 20, padding: 16, marginBottom: 14 },
  langBar:    { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  langChip:   { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  langTxt:    { fontFamily: 'Sora_600SemiBold', fontSize: 11 },
  textarea:   { fontFamily: 'Sora_400Regular', fontSize: 16, minHeight: 100, lineHeight: 24 },
  inputFoot:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  charBarWrap:{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  charBar:    { flex: 1, height: 3, borderRadius: 2, overflow: 'hidden' },
  charFill:   { height: '100%', borderRadius: 2 },
  charTxt:    { fontFamily: 'Sora_300Light', fontSize: 11, minWidth: 40 },

  // Bouton principal
  mainBtnWrap:{ marginBottom: 14 },
  mainBtn:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16, borderRadius: 16 },
  mainBtnTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },
  aiBadge:    { backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2 },
  aiBadgeTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 10, color: '#fff' },

  // Résultat
  resultCard:  { borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 14 },
  resultHead:  { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  resultIcon:  { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  resultLabel: { fontFamily: 'Sora_600SemiBold', fontSize: 12, flex: 1 },
  speakBtn:    { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  resultTxt:   { fontFamily: 'Sora_400Regular', fontSize: 18, lineHeight: 28 },

  // Lottie
  lottieCard:  { borderWidth: 1, borderRadius: 20, padding: 25, alignItems: 'center', marginBottom: 14 },
  lottieLabel: { fontFamily: 'Sora_600SemiBold', fontSize: 10, letterSpacing: 1.2, marginBottom: 8 },
  lottie:      { width: 210, height: 210 },
  replayBtn:   { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, marginTop: 10 },
  replayTxt:   { fontFamily: 'Sora_600SemiBold', fontSize: 13 },

  // Caméra
  camBox:      { height: 320, borderRadius: 22, overflow: 'hidden', marginBottom: 14, backgroundColor: '#0a0a0a', position: 'relative' },
  scanC:       { position: 'absolute', width: 20, height: 20, borderColor: 'rgba(239,68,68,0.85)' },
  cTL:         { top: 14, left: 14, borderTopWidth: 2, borderLeftWidth: 2, borderTopLeftRadius: 5 },
  cTR:         { top: 14, right: 14, borderTopWidth: 2, borderRightWidth: 2, borderTopRightRadius: 5 },
  cBL:         { bottom: 14, left: 14, borderBottomWidth: 2, borderLeftWidth: 2, borderBottomLeftRadius: 5 },
  cBR:         { bottom: 14, right: 14, borderBottomWidth: 2, borderRightWidth: 2, borderBottomRightRadius: 5 },
  recBar:      { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  recDotAnim:  { width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' },
  recTime:     { fontFamily: 'Sora_600SemiBold', fontSize: 12, color: '#fff' },
  flipBtn:     { position: 'absolute', bottom: 12, right: 12, width: 38, height: 38, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)' },
  camHint:     { position: 'absolute', bottom: 12, left: 12, right: 58, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  camHintTxt:  { fontFamily: 'Sora_300Light', fontSize: 12, color: 'rgba(255,255,255,0.72)' },
  permBox:     { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  permIcon:    { width: 56, height: 56, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.07)', alignItems: 'center', justifyContent: 'center' },
  permTxt:     { fontFamily: 'Sora_600SemiBold', fontSize: 14, color: 'rgba(255,255,255,0.65)' },
  permSub:     { fontFamily: 'Sora_300Light', fontSize: 12, color: 'rgba(255,255,255,0.38)' },
  signInputBox: {position: 'absolute', bottom: 60, left: 12,right: 12, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'transparent', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: 'transparent', },
  signInput: { flex: 1, color: 'transparent', fontFamily: 'Sora_400Regular', fontSize: 9, },

  // Simulation
  simBox: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: 12, padding: 10, marginBottom: 14 },
  simTxt: { fontFamily: 'Sora_300Light', fontSize: 12, flex: 1, lineHeight: 17 },
});



