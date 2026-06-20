// app/(auth)/verify-otp.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  Animated, KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useFonts, Sora_300Light, Sora_400Regular,
  Sora_600SemiBold, Sora_800ExtraBold,
} from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { supabase } from 'src/lib/supabase';
import { authService } from 'src/features/auth/authservice';

const OTP_LENGTH = 6;

export default function VerifyOTP() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { method, identifier } = useLocalSearchParams<{ method: string; identifier: string }>();

  const [code,         setCode]         = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [resendTimer,  setResendTimer]  = useState(30);
  const [canResend,    setCanResend]    = useState(false);
  const [loading,      setLoading]      = useState(false);

  const inputRefs = useRef<(TextInput | null)[]>(Array(OTP_LENGTH).fill(null));
  const fade  = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(20)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade,  { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(slide, { toValue: 0, friction: 10, tension: 65, useNativeDriver: true }),
    ]).start();

    setTimeout(() => inputRefs.current[0]?.focus(), 300);

    const interval = setInterval(() => {
      setResendTimer(t => {
        if (t <= 1) { clearInterval(interval); setCanResend(true); return 0; }
        return t - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // ── Vérification OTP via Supabase ────────────────────────────────────────────
  const verifyCode = async (currentCode: string[]) => {
    const fullCode = currentCode.join('');
    if (fullCode.length < OTP_LENGTH) return;

    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: identifier,
        token: fullCode,
        type:  'recovery',   // type "recovery" pour reset de mot de passe
      });
      if (error) throw error;

      // OTP valide → on peut maintenant changer le mot de passe
      router.push({ pathname: '/(auth)/reset-password', params: { identifier, method } });
    } catch (e: any) {
      Alert.alert('Code invalide', e.message ?? 'Le code est incorrect ou expiré.');
      // Réinitialise les cases et remet le focus sur la première
      setCode(Array(OTP_LENGTH).fill(''));
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } finally {
      setLoading(false);
    }
  };

  // ── Renvoi du code ───────────────────────────────────────────────────────────
  const handleResend = async () => {
    if (!canResend) return;
    try {
      await authService.resetPassword(identifier);
      setCode(Array(OTP_LENGTH).fill(''));
      setResendTimer(30);
      setCanResend(false);

      // Repart le compte à rebours
      const interval = setInterval(() => {
        setResendTimer(t => {
          if (t <= 1) { clearInterval(interval); setCanResend(true); return 0; }
          return t - 1;
        });
      }, 1000);

      inputRefs.current[0]?.focus();
      Alert.alert('Code renvoyé', 'Vérifie ta boîte email.');
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    }
  };

  // ── Saisie d'un chiffre ──────────────────────────────────────────────────────
  const handleChange = (text: string, index: number) => {
    const digit = text.replace(/[^0-9]/g, '').slice(-1);
    const newCode = [...code];
    newCode[index] = digit;
    setCode(newCode);

    if (digit) {
      if (index < OTP_LENGTH - 1) {
        inputRefs.current[index + 1]?.focus();
      } else {
        inputRefs.current[index]?.blur();
        verifyCode(newCode);
      }
    }
  };

  // ── Backspace ────────────────────────────────────────────────────────────────
  const handleKeyPress = (e: any, index: number) => {
    if (e.nativeEvent.key === 'Backspace') {
      const newCode = [...code];
      if (newCode[index]) {
        newCode[index] = '';
        setCode(newCode);
      } else if (index > 0) {
        newCode[index - 1] = '';
        setCode(newCode);
        inputRefs.current[index - 1]?.focus();
      }
    }
  };

  // ── Coller depuis le presse-papiers ─────────────────────────────────────────
  const handlePaste = (text: string, index: number) => {
    const digits = text.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH);
    if (digits.length > 1) {
      const newCode = [...code];
      digits.split('').forEach((d, i) => {
        if (index + i < OTP_LENGTH) newCode[index + i] = d;
      });
      setCode(newCode);
      const lastIndex = Math.min(index + digits.length - 1, OTP_LENGTH - 1);
      inputRefs.current[lastIndex]?.focus();
      if (newCode.every(d => d !== '')) verifyCode(newCode);
    }
  };

  if (!fontsLoaded) return null;

  const glowColor   = isDark ? 'rgba(99,102,241,0.1)'  : 'rgba(99,102,241,0.06)';
  const cornerColor = isDark ? 'rgba(99,102,241,0.4)'  : theme.primary + '55';
  const cellBg      = isDark ? 'rgba(255,255,255,0.05)' : theme.surface;
  const cellBorder  = isDark ? 'rgba(255,255,255,0.09)' : theme.border;

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <View style={[s.glow, { backgroundColor: glowColor }]} />
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBR, { borderColor: cornerColor }]} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }] }}>

            {/* En-tête */}
            <View style={s.header}>
              <View style={[s.iconWrap, { backgroundColor: theme.primary + '18', borderColor: theme.primary + '30' }]}>
                <Text style={{ fontSize: 28 }}>📨</Text>
              </View>
              <Text style={[s.title, { color: theme.textPrimary }]}>Vérification</Text>
              <Text style={[s.sub, { color: theme.textSecondary }]}>
                Code envoyé {method === 'email' ? 'à' : 'au'}{'\n'}
                <Text style={{ color: theme.primary }}>{identifier}</Text>
              </Text>
            </View>

            {/* Cases OTP */}
            <View style={s.otpRow}>
              {code.map((digit, index) => (
                <TextInput
                  key={index}
                  ref={ref => { inputRefs.current[index] = ref; }}
                  style={[
                    s.otpCell,
                    { backgroundColor: cellBg, borderColor: cellBorder, color: theme.textPrimary },
                    focusedIndex === index && { borderColor: theme.primary, backgroundColor: theme.primary + '12' },
                    digit !== '' && focusedIndex !== index && { borderColor: theme.primary + '50' },
                  ]}
                  value={digit}
                  onChangeText={text => {
                    if (text.length > 1) { handlePaste(text, index); return; }
                    handleChange(text, index);
                  }}
                  onKeyPress={e => handleKeyPress(e, index)}
                  onFocus={() => setFocusedIndex(index)}
                  onBlur={() => setFocusedIndex(null)}
                  keyboardType="numeric"
                  maxLength={OTP_LENGTH}
                  textAlign="center"
                  selectTextOnFocus
                  editable={!loading}
                />
              ))}
            </View>

            {/* Points de progression */}
            <View style={s.progressRow}>
              {code.map((d, i) => (
                <View key={i} style={[s.progressDot, { backgroundColor: d ? theme.primary : cellBorder }]} />
              ))}
            </View>

            {/* Loading ou renvoi */}
            {loading ? (
              <View style={s.resendRow}>
                <ActivityIndicator color={theme.primary} />
                <Text style={[s.resendText, { color: theme.textSecondary, marginLeft: 8 }]}>
                  Vérification...
                </Text>
              </View>
            ) : (
              <TouchableOpacity style={s.resendRow} onPress={handleResend} disabled={!canResend}>
                <Text style={[s.resendText, { color: theme.textSecondary }]}>
                  Pas reçu ?{' '}
                  <Text style={{ color: canResend ? theme.primary : theme.textSecondary }}>
                    {canResend ? 'Renvoyer le code' : `Renvoyer dans ${resendTimer}s`}
                  </Text>
                </Text>
              </TouchableOpacity>
            )}

            {/* Bouton valider manuel */}
            {code.every(d => d !== '') && !loading && (
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => verifyCode(code)}
                style={s.btnWrap}
              >
                <LinearGradient
                  colors={[theme.primary, theme.primaryDark]}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={s.btn}
                >
                  <Text style={s.btnText}>Vérifier le code</Text>
                  <Text style={s.btnArrow}>→</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}

            {/* Retour */}
            <TouchableOpacity onPress={() => router.back()} style={s.backRow}>
              <Text style={[s.backText, { color: theme.textSecondary }]}>← Retour</Text>
            </TouchableOpacity>

          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1 },
  glow:   { position: 'absolute', top: -120, alignSelf: 'center', width: 280, height: 280, borderRadius: 140 },
  corner: { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL:    { top: 48, left: 24,  borderTopWidth: 1,    borderLeftWidth: 1  },
  cTR:    { top: 48, right: 24, borderTopWidth: 1,    borderRightWidth: 1 },
  cBL:    { bottom: 32, left: 24,  borderBottomWidth: 1, borderLeftWidth: 1  },
  cBR:    { bottom: 32, right: 24, borderBottomWidth: 1, borderRightWidth: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 60 },
  header:   { marginBottom: 40, alignItems: 'center' },
  iconWrap: { width: 72, height: 72, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title:    { fontFamily: 'Sora_800ExtraBold', fontSize: 28, letterSpacing: -0.8, marginBottom: 8 },
  sub:      { fontFamily: 'Sora_300Light', fontSize: 14, textAlign: 'center', lineHeight: 22 },
  otpRow:  { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 16 },
  otpCell: {
    width: 48, height: 56,
    borderWidth: 1.5, borderRadius: 13,
    fontFamily: 'Sora_600SemiBold', fontSize: 24,
  },
  progressRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 32 },
  progressDot: { width: 6, height: 6, borderRadius: 3 },
  resendRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 24 },
  resendText: { fontFamily: 'Sora_400Regular', fontSize: 14 },
  btnWrap: { marginBottom: 20 },
  btn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 15, borderRadius: 13 },
  btnText: { fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },
  btnArrow:{ fontSize: 17, color: 'rgba(255,255,255,0.65)' },
  backRow:  { alignItems: 'center' },
  backText: { fontFamily: 'Sora_400Regular', fontSize: 14 },
});