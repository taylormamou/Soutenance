// app/(auth)/reset-success.tsx
import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';

const { width } = Dimensions.get('window');

export default function ResetSuccess() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  // ── Animations ───────────────────────────────────────────────────────────────
  const fade       = useRef(new Animated.Value(0)).current;
  const slideY     = useRef(new Animated.Value(30)).current;
  const checkScale = useRef(new Animated.Value(0)).current;
  const checkOpacity = useRef(new Animated.Value(0)).current;
  const ring1Scale = useRef(new Animated.Value(0.6)).current;
  const ring1Opacity = useRef(new Animated.Value(0)).current;
  const ring2Scale = useRef(new Animated.Value(0.6)).current;
  const ring2Opacity = useRef(new Animated.Value(0)).current;
  const glowPulse  = useRef(new Animated.Value(1)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    // 1. Fondu + glissement du contenu texte
    Animated.parallel([
      Animated.timing(fade,  { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, friction: 10, tension: 60, useNativeDriver: true }),
    ]).start();

    // 2. Icône ✓ qui apparaît avec un rebond après 200ms
    Animated.sequence([
      Animated.delay(200),
      Animated.parallel([
        Animated.spring(checkScale,   { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
        Animated.timing(checkOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]),
    ]).start();

    // 3. Anneau 1 — se dilate après l'icône
    Animated.sequence([
      Animated.delay(450),
      Animated.parallel([
        Animated.timing(ring1Opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(ring1Scale,   { toValue: 1, friction: 7, tension: 50, useNativeDriver: true }),
      ]),
      Animated.timing(ring1Opacity, { toValue: 0.3, duration: 600, useNativeDriver: true }),
    ]).start();

    // 4. Anneau 2 — se dilate légèrement après
    Animated.sequence([
      Animated.delay(650),
      Animated.parallel([
        Animated.timing(ring2Opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.spring(ring2Scale,   { toValue: 1, friction: 7, tension: 40, useNativeDriver: true }),
      ]),
      Animated.timing(ring2Opacity, { toValue: 0.15, duration: 800, useNativeDriver: true }),
    ]).start();

    // 5. Pulsation douce et continue de l'icône
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, { toValue: 1.08, duration: 1600, useNativeDriver: true }),
        Animated.timing(glowPulse, { toValue: 1,    duration: 1600, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  if (!fontsLoaded) return null;

  // ── Couleurs dynamiques ──────────────────────────────────────────────────────
  const glowColor   = isDark ? 'rgba(16,185,129,0.12)' : 'rgba(16,185,129,0.08)';
  const cornerColor = isDark ? 'rgba(99,102,241,0.4)'  : theme.primary + '55';
  const SUCCESS     = theme.success; // #10B981 / #34D399

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      {/* Lueur verte en fond — subtile */}
      <View style={[s.bgGlow, { backgroundColor: glowColor }]} />

      {/* Accent top-right indigo */}
      <View style={[s.accentTR, { backgroundColor: isDark ? 'rgba(99,102,241,0.07)' : 'rgba(99,102,241,0.05)' }]} />

      {/* Coins HUD */}
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBR, { borderColor: cornerColor }]} />

      {/* ── Zone icône avec anneaux ── */}
      <Animated.View style={[s.iconArea, { opacity: checkOpacity, transform: [{ scale: checkScale }] }]}>

        {/* Anneau externe */}
        <Animated.View style={[
          s.ring, s.ring2,
          { borderColor: SUCCESS, opacity: ring2Opacity, transform: [{ scale: ring2Scale }] },
        ]} />

        {/* Anneau interne */}
        <Animated.View style={[
          s.ring, s.ring1,
          { borderColor: SUCCESS, opacity: ring1Opacity, transform: [{ scale: ring1Scale }] },
        ]} />

        {/* Cercle principal pulsant */}
        <Animated.View style={{ transform: [{ scale: glowPulse }] }}>
          <LinearGradient
            colors={['#34D399', '#10B981', '#059669']}
            start={{ x: 0.2, y: 0 }} end={{ x: 1, y: 1 }}
            style={s.iconCircle}
          >
            {/* Reflet glossy */}
            <View style={s.iconGloss} />
            {/* Coche ✓ */}
            <Text style={s.checkMark}>✓</Text>
          </LinearGradient>
        </Animated.View>
      </Animated.View>

      {/* ── Contenu texte ── */}
      <Animated.View style={[s.content, { opacity: fade, transform: [{ translateY: slideY }] }]}>

        {/* Badge statut */}
        <View style={[s.badge, { backgroundColor: SUCCESS + '18', borderColor: SUCCESS + '40' }]}>
          <View style={[s.badgeDot, { backgroundColor: SUCCESS }]} />
          <Text style={[s.badgeText, { color: SUCCESS }]}>MOT DE PASSE RÉINITIALISÉ</Text>
        </View>

        {/* Titre */}
        <Text style={[s.title, { color: theme.textPrimary }]}>
          Tout est en ordre <Text style={{ color: SUCCESS }}>!</Text>
        </Text>

        {/* Message */}
        <Text style={[s.message, { color: theme.textSecondary }]}>
          Ton mot de passe a été mis à jour avec succès.{'\n'}
          Tu peux maintenant te reconnecter.
        </Text>

        {/* Séparateur décoratif */}
        <View style={s.dividerRow}>
          <View style={[s.dividerLine, { backgroundColor: theme.border }]} />
          <View style={[s.dividerDot, { backgroundColor: theme.primary }]} />
          <View style={[s.dividerLine, { backgroundColor: theme.border }]} />
        </View>

        {/* ── Bouton principal ── */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => router.replace('/(auth)/login')}
          style={s.btnWrap}
        >
          <LinearGradient
            colors={[theme.primary, theme.primaryDark]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={s.btn}
          >
            <Text style={s.btnText}>Se reconnecter</Text>
            <Text style={s.btnArrow}>→</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* Retour accueil */}
        <TouchableOpacity onPress={() => router.replace('/(auth)/login')}>
          <Text style={[s.backText, { color: theme.textSecondary }]}>
            Retour à l'accueil
          </Text>
        </TouchableOpacity>

      </Animated.View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const ICON_SIZE = 100;
const RING1     = ICON_SIZE + 40;
const RING2     = ICON_SIZE + 80;

const s = StyleSheet.create({
  root:     { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },

  // Fonds décoratifs
  bgGlow:   { position: 'absolute', bottom: -80, alignSelf: 'center', width: 300, height: 300, borderRadius: 150 },
  accentTR: { position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: 100 },

  // Coins HUD
  corner:   { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL:      { top: 48, left: 24,  borderTopWidth: 1,    borderLeftWidth: 1  },
  cTR:      { top: 48, right: 24, borderTopWidth: 1,    borderRightWidth: 1 },
  cBL:      { bottom: 48, left: 24,  borderBottomWidth: 1, borderLeftWidth: 1  },
  cBR:      { bottom: 48, right: 24, borderBottomWidth: 1, borderRightWidth: 1 },

  // Zone icône
  iconArea: { width: RING2, height: RING2, alignItems: 'center', justifyContent: 'center', marginBottom: 40 },
  ring:     { position: 'absolute', borderWidth: 1, borderRadius: 999 },
  ring1:    { width: RING1, height: RING1 },
  ring2:    { width: RING2, height: RING2 },
  iconCircle: {
    width: ICON_SIZE, height: ICON_SIZE, borderRadius: ICON_SIZE / 2,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    shadowColor: '#10B981', shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5, shadowRadius: 20, elevation: 12,
  },
  iconGloss: {
    position: 'absolute', top: '10%', left: '15%',
    width: '45%', height: '30%', borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    transform: [{ rotate: '-20deg' }],
  },
  checkMark: { fontSize: 44, color: '#fff', fontWeight: 'bold', marginTop: 4 },

  // Contenu
  content:  { alignItems: 'center', width: '100%' },
  badge:    { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 5, marginBottom: 20 },
  badgeDot: { width: 5, height: 5, borderRadius: 3 },
  badgeText:{ fontFamily: 'Sora_600SemiBold', fontSize: 10, letterSpacing: 1.5 },
  title:    { fontFamily: 'Sora_800ExtraBold', fontSize: 34, letterSpacing: -1, marginBottom: 12, textAlign: 'center' },
  message:  { fontFamily: 'Sora_300Light', fontSize: 15, textAlign: 'center', lineHeight: 24, marginBottom: 28 },

  // Séparateur
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 28, width: '60%' },
  dividerLine:{ flex: 1, height: 1 },
  dividerDot: { width: 5, height: 5, borderRadius: 3 },

  // Bouton
  btnWrap:  { width: '100%', marginBottom: 16 },
  btn:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 15, borderRadius: 13 },
  btnText:  { fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },
  btnArrow: { fontSize: 17, color: 'rgba(255,255,255,0.65)' },

  // Retour
  backText: { fontFamily: 'Sora_300Light', fontSize: 14 },
});