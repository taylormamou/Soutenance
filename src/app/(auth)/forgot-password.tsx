// app/(auth)/forgot-password.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  Animated, KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useFonts, Sora_300Light, Sora_400Regular,
  Sora_600SemiBold, Sora_800ExtraBold,
} from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { authService } from 'src/features/auth/authservice';

export default function ForgotPassword() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const [email,   setEmail]   = useState('');
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);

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
  }, []);

  const handleSend = async () => {
    if (!email.trim())
      return Alert.alert('Champ requis', 'Entre ton adresse email.');

    setLoading(true);
    try {
      await authService.resetPassword(email.trim());
      // Redirige vers la saisie OTP, on passe l'email en paramètre
      router.push({ pathname: '/(auth)/verify-otp', params: { method: 'email', identifier: email.trim() } });
    } catch (e: any) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) return null;

  const glowColor    = isDark ? 'rgba(99,102,241,0.1)'  : 'rgba(99,102,241,0.06)';
  const cornerColor  = isDark ? 'rgba(99,102,241,0.4)'  : theme.primary + '55';
  const fieldBg      = isDark ? 'rgba(255,255,255,0.05)' : theme.surface;
  const fieldBorder  = isDark ? 'rgba(255,255,255,0.09)' : theme.border;
  const fieldFocusBg = isDark ? 'rgba(99,102,241,0.06)'  : theme.primary + '0D';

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
                <Text style={{ fontSize: 28 }}>🔑</Text>
              </View>
              <Text style={[s.title, { color: theme.textPrimary }]}>Mot de passe oublié ?</Text>
              <Text style={[s.sub, { color: theme.textSecondary }]}>
                Entre ton email, on t'envoie un lien de réinitialisation.
              </Text>
            </View>

            {/* Champ email */}
            <Text style={[s.label, { color: theme.textSecondary }]}>Email</Text>
            <View style={[
              s.field,
              { backgroundColor: fieldBg, borderColor: fieldBorder },
              focused && { borderColor: theme.primary, backgroundColor: fieldFocusBg },
            ]}>
              <Text style={s.ico}>✉</Text>
              <TextInput
                style={[s.input, { color: theme.textPrimary }]}
                placeholder="ton@email.com"
                placeholderTextColor={theme.textSecondary + '80'}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
              />
            </View>

            {/* Bouton */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleSend}
              disabled={loading}
              style={[s.btnWrap, loading && { opacity: 0.7 }]}
            >
              <LinearGradient
                colors={[theme.primary, theme.primaryDark]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={s.btn}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <><Text style={s.btnText}>Envoyer le lien</Text><Text style={s.btnArrow}>→</Text></>
                }
              </LinearGradient>
            </TouchableOpacity>

            {/* Retour */}
            <TouchableOpacity onPress={() => router.back()} style={s.backRow}>
              <Text style={[s.backText, { color: theme.textSecondary }]}>← Retour à la connexion</Text>
            </TouchableOpacity>

          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root:     { flex: 1 },
  glow:     { position: 'absolute', top: -120, alignSelf: 'center', width: 280, height: 280, borderRadius: 140 },
  corner:   { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL:      { top: 48, left: 24,  borderTopWidth: 1,    borderLeftWidth: 1  },
  cTR:      { top: 48, right: 24, borderTopWidth: 1,    borderRightWidth: 1 },
  cBL:      { bottom: 32, left: 24,  borderBottomWidth: 1, borderLeftWidth: 1  },
  cBR:      { bottom: 32, right: 24, borderBottomWidth: 1, borderRightWidth: 1 },
  scroll:   { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 80 },
  header:   { marginBottom: 36, alignItems: 'center' },
  iconWrap: { width: 72, height: 72, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title:    { fontFamily: 'Sora_800ExtraBold', fontSize: 28, letterSpacing: -0.8, marginBottom: 8, textAlign: 'center' },
  sub:      { fontFamily: 'Sora_300Light', fontSize: 14, textAlign: 'center', lineHeight: 22, color: '#888' },
  label:    { fontFamily: 'Sora_400Regular', fontSize: 12, marginBottom: 8 },
  field:    { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 2, marginBottom: 24 },
  ico:      { fontSize: 15 },
  input:    { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15, paddingVertical: 13 },
  btnWrap:  { marginBottom: 20 },
  btn:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 15, borderRadius: 13 },
  btnText:  { fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },
  btnArrow: { fontSize: 17, color: 'rgba(255,255,255,0.65)' },
  backRow:  { alignItems: 'center' },
  backText: { fontFamily: 'Sora_400Regular', fontSize: 14 },
});