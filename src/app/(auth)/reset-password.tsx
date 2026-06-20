// app/(auth)/reset-password.tsx
import { useEffect, useRef, useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  Animated, KeyboardAvoidingView, Platform, ScrollView,
  Alert, Keyboard, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useFonts, Sora_300Light, Sora_400Regular,
  Sora_600SemiBold, Sora_800ExtraBold,
} from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { authService } from 'src/features/auth/authservice';

// ── Champ mot de passe — défini HORS du composant pour éviter la perte de focus
type PasswordFieldProps = {
  id: string;
  label: string;
  value: string;
  show: boolean;
  focused: string | null;
  fieldBg: string;
  fieldBorder: string;
  fieldFocusBg: string;
  primaryColor: string;
  textPrimary: string;
  textSecondary: string;
  editable: boolean;
  onToggle: () => void;
  onChange: (v: string) => void;
  onFocus: (id: string) => void;
  onBlur: () => void;
};

function PasswordField({
  id, label, value, show, focused, editable,
  fieldBg, fieldBorder, fieldFocusBg,
  primaryColor, textPrimary, textSecondary,
  onToggle, onChange, onFocus, onBlur,
}: PasswordFieldProps) {
  return (
    <View style={s.fieldGroup}>
      <Text style={[s.label, { color: textSecondary }]}>{label}</Text>
      <View style={[
        s.field,
        { backgroundColor: fieldBg, borderColor: fieldBorder },
        focused === id && { borderColor: primaryColor, backgroundColor: fieldFocusBg },
      ]}>
        <Text style={s.ico}>🔒</Text>
        <TextInput
          style={[s.input, { color: textPrimary }]}
          placeholder="••••••••"
          placeholderTextColor={textSecondary + '80'}
          secureTextEntry={!show}
          value={value}
          onChangeText={onChange}
          onFocus={() => onFocus(id)}
          onBlur={onBlur}
          blurOnSubmit={false}
          returnKeyType="next"
          editable={editable}
        />
        <TouchableOpacity onPress={onToggle} onPressIn={e => e.preventDefault?.()}>
          <Text style={s.ico}>{show ? '🙈' : '👁'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function ResetPassword() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const [newPassword,     setNewPassword]     = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNew,         setShowNew]         = useState(false);
  const [showConfirm,     setShowConfirm]     = useState(false);
  const [focused,         setFocused]         = useState<string | null>(null);
  const [loading,         setLoading]         = useState(false);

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

  const handleFocus   = useCallback((id: string) => setFocused(id), []);
  const handleBlur    = useCallback(() => setFocused(null), []);
  const toggleNew     = useCallback(() => setShowNew(v => !v), []);
  const toggleConfirm = useCallback(() => setShowConfirm(v => !v), []);

  // ── Force du mot de passe ────────────────────────────────────────────────────
  const getStrength = () => {
    const p = newPassword;
    let score = 0;
    if (p.length >= 8)                          score++;
    if (/[A-Z]/.test(p))                        score++;
    if (/[0-9]/.test(p))                        score++;
    if (/[^A-Za-z0-9]/.test(p))                score++;
    return score; // 0-4
  };
  const strength      = getStrength();
  const strengthColor = strength <= 1 ? theme.error : strength === 2 ? '#F59E0B' : strength === 3 ? '#84CC16' : theme.success;
  const strengthLabel = strength <= 1 ? 'Faible' : strength === 2 ? 'Moyen' : strength === 3 ? 'Fort' : 'Très fort 💪';

  // ── Soumission ───────────────────────────────────────────────────────────────
  const handleReset = async () => {
    Keyboard.dismiss();

    if (!newPassword || !confirmPassword)
      return Alert.alert('Champs requis', 'Remplis les deux champs.');
    if (newPassword !== confirmPassword)
      return Alert.alert('Erreur', 'Les mots de passe ne correspondent pas.');
    if (newPassword.length < 8)
      return Alert.alert('Trop court', 'Minimum 8 caractères requis.');

    setLoading(true);
    try {
      // Supabase a déjà une session active grâce au verifyOtp précédent
      await authService.updatePassword(newPassword);
      router.replace('/(auth)/reset-success');
    } catch (e: any) {
      Alert.alert('Erreur', e.message ?? 'Impossible de réinitialiser le mot de passe.');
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

  const fieldSharedProps = {
    focused, fieldBg, fieldBorder, fieldFocusBg,
    primaryColor:  theme.primary,
    textPrimary:   theme.textPrimary,
    textSecondary: theme.textSecondary,
    editable:      !loading,
    onFocus: handleFocus,
    onBlur:  handleBlur,
  };

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <View style={[s.glow, { backgroundColor: glowColor }]} />
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBR, { borderColor: cornerColor }]} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }] }}>

            {/* En-tête */}
            <View style={s.header}>
              <View style={[s.iconWrap, { backgroundColor: theme.primary + '18', borderColor: theme.primary + '30' }]}>
                <Text style={{ fontSize: 28 }}>🔐</Text>
              </View>
              <Text style={[s.title, { color: theme.textPrimary }]}>Nouveau mot de passe</Text>
              <Text style={[s.sub, { color: theme.textSecondary }]}>
                Choisis un mot de passe sécurisé
              </Text>
            </View>

            {/* Indicateur de force */}
            {newPassword.length > 0 && (
              <View style={s.strengthWrap}>
                {[1, 2, 3, 4].map(lvl => (
                  <View
                    key={lvl}
                    style={[s.strengthBar, { backgroundColor: lvl <= strength ? strengthColor : fieldBorder }]}
                  />
                ))}
                <Text style={[s.strengthLabel, { color: strengthColor }]}>{strengthLabel}</Text>
              </View>
            )}

            {/* Champs */}
            <PasswordField
              {...fieldSharedProps}
              id="new"
              label="Nouveau mot de passe"
              value={newPassword}
              show={showNew}
              onToggle={toggleNew}
              onChange={setNewPassword}
            />

            <PasswordField
              {...fieldSharedProps}
              id="confirm"
              label="Confirmer le mot de passe"
              value={confirmPassword}
              show={showConfirm}
              onToggle={toggleConfirm}
              onChange={setConfirmPassword}
            />

            {/* Indicateur de correspondance */}
            {confirmPassword.length > 0 && (
              <Text style={[s.matchHint, {
                color: newPassword === confirmPassword ? theme.success : theme.error,
              }]}>
                {newPassword === confirmPassword
                  ? '✓ Les mots de passe correspondent'
                  : '✗ Ne correspondent pas'}
              </Text>
            )}

            {/* Bouton */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleReset}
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
                  : <><Text style={s.btnText}>Réinitialiser</Text><Text style={s.btnArrow}>→</Text></>
                }
              </LinearGradient>
            </TouchableOpacity>

            {/* Retour */}
            <TouchableOpacity onPress={() => router.back()} style={s.backRow}>
              <Text style={[s.backText, { color: theme.textSecondary }]}>← Annuler</Text>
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
  scroll:   { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 60 },
  header:   { marginBottom: 32, alignItems: 'center' },
  iconWrap: { width: 72, height: 72, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title:    { fontFamily: 'Sora_800ExtraBold', fontSize: 28, letterSpacing: -0.8, marginBottom: 6 },
  sub:      { fontFamily: 'Sora_300Light', fontSize: 14 },
  fieldGroup:   { marginBottom: 16 },
  label:        { fontFamily: 'Sora_400Regular', fontSize: 12, marginBottom: 8 },
  field:        { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 2 },
  ico:          { fontSize: 15 },
  input:        { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15, paddingVertical: 13 },
  strengthWrap: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16, marginTop: -4 },
  strengthBar:  { flex: 1, height: 3, borderRadius: 2 },
  strengthLabel:{ fontFamily: 'Sora_300Light', fontSize: 12, minWidth: 70 },
  matchHint:    { fontFamily: 'Sora_400Regular', fontSize: 12, marginTop: -8, marginBottom: 16 },
  btnWrap:  { marginTop: 8, marginBottom: 24 },
  btn:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 15, borderRadius: 13 },
  btnText:  { fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },
  btnArrow: { fontSize: 17, color: 'rgba(255,255,255,0.65)' },
  backRow:  { alignItems: 'center', marginTop: 4 },
  backText: { fontFamily: 'Sora_400Regular', fontSize: 14 },
});