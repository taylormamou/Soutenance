// app/(auth)/login.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  Animated, KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import * as WebBrowser from 'expo-web-browser';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useTheme } from 'src/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from 'src/features/auth/authprovider';
import { supabase } from '@/src/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

export default function Login() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { login, refreshUser } = useAuth();

  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [focused,  setFocused]  = useState<string | null>(null);
  const [loading,  setLoading]  = useState(false);

  // Ajoute ces états en haut
  const [phoneStep,  setPhoneStep]  = useState<'idle' | 'otp'>('idle');
  const [phone,      setPhone]      = useState('');
  const [otp,        setOtp]        = useState('');

  // ── Animations ───────────────────────────────────────────────────────────────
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

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleEmail = async () => {
    if (!email || !password)
      return Alert.alert('Champs requis', 'Remplis tous les champs.');
    setLoading(true);
    try {
      await login({ email, password });
      router.replace('/(app)');
    } catch (e: any) {
      Alert.alert('Erreur de connexion', e.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Connexion Google (via Supabase OAuth) ────────────────────────────────────
  const handleGoogle = async () => {
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: 'monmiroir://auth/callback',  // ton scheme
          skipBrowserRedirect: true,
        },
      });

      if (error) throw error;
      if (!data.url) throw new Error('Pas d\'URL OAuth');

      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        'monmiroir://auth/callback'
      );

      if (result.type === 'success' && result.url) {
        // ⚠️ Supabase renvoie les tokens dans le FRAGMENT de l'URL
        // (après le `#`), pas dans les query params (après le `?`).
        // `url.searchParams` ne lit jamais le fragment : il faut le parser
        // manuellement avec URLSearchParams.
        const hash = result.url.split('#')[1] ?? '';
        const params = new URLSearchParams(hash);
        const access_token  = params.get('access_token');
        const refresh_token = params.get('refresh_token');

        if (access_token && refresh_token) {
          await supabase.auth.setSession({ access_token, refresh_token });
          await refreshUser();
          router.replace('/(app)');
        } else {
          Alert.alert('Erreur Google', "Impossible de récupérer la session.");
        }
      }
    } catch (e: any) {
      Alert.alert('Erreur Google', e.message);
    }
  };


  const handleApple = async () => {
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) throw new Error('Token Apple manquant');

      // ← Passe le token à Supabase directement
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: credential.identityToken,
      });

      if (error) throw error;

      await refreshUser();
      router.replace('/(app)');
    } catch (e: any) {
      if (e.code !== 'ERR_REQUEST_CANCELED') {
        Alert.alert('Erreur Apple', e.message);
      }
    }
  };



  // ── Connexion par Téléphone ───────────────────────────────────────────────
  const handlePhone = async () => {
    if (phoneStep === 'idle') {
      let fullPhone = phone.trim();
      if (!fullPhone.startsWith('+')) {
        fullPhone = '+237' + fullPhone.replace(/\s/g, '');
      }

      setLoading(true);
      try {
        const { error } = await supabase.auth.signInWithOtp({
          phone: fullPhone,
        });

        if (error) throw error;

        setPhoneStep('otp');
        Alert.alert('Code envoyé', `Un SMS a été envoyé au ${fullPhone}`);
      } catch (e: any) {
        Alert.alert('Erreur', e.message);
      } finally {
        setLoading(false);
      }
    } else {
      // Vérification OTP (inchangé)
      if (!otp.trim()) return Alert.alert('Erreur', 'Entre le code');

      setLoading(true);
      try {
        const { error } = await supabase.auth.verifyOtp({
          phone: phone.startsWith('+') ? phone : '+237' + phone.replace(/\s/g, ''),
          token: otp.trim(),
          type: 'sms',
        });

        if (error) throw error;

        await refreshUser();
        router.replace('/(app)');
      } catch (e: any) {
        Alert.alert('Code invalide', e.message);
      } finally {
        setLoading(false);
      }
    }
  };

  if (!fontsLoaded) return null;

  // ── Couleurs dynamiques ───────────────────────────────────────────────────────
  const glowColor    = isDark ? 'rgba(99,102,241,0.1)'  : 'rgba(99,102,241,0.06)';
  const cornerColor  = isDark ? 'rgba(99,102,241,0.4)'  : theme.primary + '55';
  const fieldBg      = isDark ? 'rgba(255,255,255,0.05)' : theme.surface;
  const fieldBorder  = isDark ? 'rgba(255,255,255,0.09)' : theme.border;
  const fieldFocusBg = isDark ? 'rgba(99,102,241,0.06)'  : theme.primary + '0D';
  const sepColor     = isDark ? 'rgba(255,255,255,0.07)' : theme.border;
  const sepTextColor = isDark ? 'rgba(255,255,255,0.25)' : theme.textSecondary;
  const phoneBtnBg   = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const phoneBorder  = isDark ? 'rgba(255,255,255,0.08)' : theme.border;

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      {/* Lueur décorative */}
      <View style={[s.glow, { backgroundColor: glowColor }]} />

      {/* Coins HUD */}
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
              <Text style={[s.title, { color: theme.textPrimary }]}>
                Bon retour <Text style={s.wave}>👋</Text>
              </Text>
              <Text style={[s.sub, { color: theme.textSecondary }]}>
                Connecte-toi pour continuer
              </Text>
            </View>

            {/* Email */}
            <View style={s.fieldGroup}>
              <Text style={[s.label, { color: theme.textSecondary }]}>Email</Text>
              <View style={[
                s.field,
                { backgroundColor: fieldBg, borderColor: fieldBorder },
                focused === 'email' && { borderColor: theme.primary, backgroundColor: fieldFocusBg },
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
                  onFocus={() => setFocused('email')}
                  onBlur={() => setFocused(null)}
                />
              </View>
            </View>

            {/* Mot de passe */}
            <View style={s.fieldGroup}>
              <View style={s.labelRow}>
                <Text style={[s.label, { color: theme.textSecondary }]}>Mot de passe</Text>
                <TouchableOpacity onPress={() => router.push('/(auth)/forgot-password')}>
                  <Text style={[s.forgot, { color: theme.primary }]}>Oublié ?</Text>
                </TouchableOpacity>
              </View>
              <View style={[
                s.field,
                { backgroundColor: fieldBg, borderColor: fieldBorder },
                focused === 'pass' && { borderColor: theme.primary, backgroundColor: fieldFocusBg },
              ]}>
                <Text style={s.ico}>🔒</Text>
                <TextInput
                  style={[s.input, { color: theme.textPrimary }]}
                  placeholder="••••••••"
                  placeholderTextColor={theme.textSecondary + '80'}
                  secureTextEntry={!showPass}
                  value={password}
                  onChangeText={setPassword}
                  onFocus={() => setFocused('pass')}
                  onBlur={() => setFocused(null)}
                />
                <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                  <Text style={s.ico}>{showPass ? '🙈' : '👁'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Bouton principal */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleEmail}
              disabled={loading}
              style={[s.btnWrap, loading && { opacity: 0.7 }]}
            >
              <LinearGradient
                colors={[theme.primary, theme.primaryDark]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={s.btn}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={s.btnText}>Se connecter</Text>
                    <Text style={s.btnArrow}>→</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Séparateur */}
            <View style={s.sep}>
              <View style={[s.sepLine, { backgroundColor: sepColor }]} />
              <Text style={[s.sepText, { color: sepTextColor }]}>ou</Text>
              <View style={[s.sepLine, { backgroundColor: sepColor }]} />
            </View>

            {/* Google */}
            <TouchableOpacity
              style={[s.socialBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
              activeOpacity={0.85}
              onPress={handleGoogle}
            >
              <Text style={s.googleG}>G</Text>
              <Text style={[s.socialLabel, { color: theme.textPrimary }]}>Continuer avec Google</Text>
              <Text style={[s.chevron, { color: theme.textSecondary }]}>›</Text>
            </TouchableOpacity>

            {/* Apple (iOS uniquement) */}
            {Platform.OS === 'ios' && (
              <TouchableOpacity style={[s.socialBtn, s.appleBtn]} activeOpacity={0.85} onPress={handleApple}>
                <Ionicons name="logo-apple" size={18} color="#fff" />
                <Text style={[s.socialLabel, { color: '#fff' }]}>Continuer avec Apple</Text>
                <Text style={[s.chevron, { color: 'rgba(255,255,255,0.35)' }]}>›</Text>
              </TouchableOpacity>
            )}
{/*  
            {/* Téléphone */}

{/* ======================= Section Téléphone ======================= */}
{/* <View style={[s.fieldGroup, { marginTop: 8 }]}>
        <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder }]}>
          <Text style={s.ico}>📱</Text>
          <TextInput
            style={[s.input, { color: theme.textPrimary }]}
            placeholder="+237 6XX XXX XXX"
            placeholderTextColor={theme.textSecondary + '80'}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
            editable={phoneStep === 'idle'}
          />
        </View> */}

        {/* {phoneStep === 'otp' && (
          <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder, marginTop: 12 }]}>
            <Text style={s.ico}>🔑</Text>
            <TextInput
              style={[s.input, { color: theme.textPrimary }]}
              placeholder="Code à 6 chiffres"
              placeholderTextColor={theme.textSecondary + '80'}
              keyboardType="number-pad"
              maxLength={6}
              value={otp}
              onChangeText={setOtp}
            />
          </View>
        )} */}

        {/* <TouchableOpacity
          activeOpacity={0.88}
          onPress={handlePhone}
          disabled={loading}
          style={[s.btnWrap, { marginTop: 16 }, loading && { opacity: 0.7 }]}
        >
          <LinearGradient
            colors={[theme.primary, theme.primaryDark]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={s.btn}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name={phoneStep === 'idle' ? "chatbubble-outline" : "checkmark-circle-outline"} size={18} color="#fff" />
                <Text style={s.btnText}>
                  {phoneStep === 'idle' ? "Envoyer le code SMS" : "Vérifier le code"}
                </Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>
      
</View> */}

            {/* Lien inscription */}
            <View style={s.register}>
              <Text style={[s.registerText, { color: theme.textSecondary }]}>
                Pas encore de compte ?{' '}
              </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                <Text style={[s.registerLink, { color: theme.primary }]}>S'inscrire</Text>
              </TouchableOpacity>
            </View>

          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// ── Styles statiques (couleurs injectées inline via theme) ────────────────────
const s = StyleSheet.create({
  root: { flex: 1 },

  // Lueur haut de page
  glow: {
    position: 'absolute', top: -120, alignSelf: 'center',
    width: 280, height: 280, borderRadius: 140,
  },

  // Coins HUD
  corner: { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL: { top: 48, left: 24, borderTopWidth: 1, borderLeftWidth: 1 },
  cTR: { top: 48, right: 24, borderTopWidth: 1, borderRightWidth: 1 },
  cBL: { bottom: 32, left: 24, borderBottomWidth: 1, borderLeftWidth: 1 },
  cBR: { bottom: 32, right: 24, borderBottomWidth: 1, borderRightWidth: 1 },

  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 80 },

  // En-tête
  header:  { marginBottom: 32 },
  title:   { fontFamily: 'Sora_800ExtraBold', fontSize: 34, letterSpacing: -1, marginBottom: 6 },
  wave:    { fontSize: 30 },
  sub:     { fontFamily: 'Sora_300Light', fontSize: 14 },

  // Champs
  fieldGroup: { marginBottom: 16 },
  labelRow:   { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  label:      { fontFamily: 'Sora_400Regular', fontSize: 12, marginBottom: 8 },
  forgot:     { fontFamily: 'Sora_400Regular', fontSize: 12 },
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 2,
  },
  ico:   { fontSize: 15 },
  input: { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15, paddingVertical: 13 },

  // Bouton principal
  btnWrap: { marginTop: 4, marginBottom: 28 },
  btn:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 15, borderRadius: 13 },
  btnText: { fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },
  btnArrow:{ fontSize: 17, color: 'rgba(255,255,255,0.65)' },

  // Séparateur
  sep:     { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  sepLine: { flex: 1, height: 1 },
  sepText: { fontFamily: 'Sora_300Light', fontSize: 13 },

  // Boutons sociaux
  socialBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderWidth: 1, borderRadius: 13, paddingVertical: 13, paddingHorizontal: 16, marginBottom: 10,
  },
  appleBtn:   { backgroundColor: '#111827', borderColor: 'rgba(255,255,255,0.1)' },
  googleG:    { fontSize: 16, fontWeight: '800', color: '#4285F4', width: 20, textAlign: 'center' },
  appleIcon:  { fontSize: 18, color: '#fff', width: 20, textAlign: 'center' },
  socialLabel:{ flex: 1, fontFamily: 'Sora_600SemiBold', fontSize: 14 },
  chevron:    { fontSize: 20 },

  // Inscription
  register:     { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  registerText: { fontFamily: 'Sora_300Light', fontSize: 14 },
  registerLink: { fontFamily: 'Sora_600SemiBold', fontSize: 14 },
});