// app/index.tsx
import { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts, Sora_300Light, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';

const { width } = Dimensions.get('window');
const ORB = 110;

export default function SplashScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  // ── Valeurs animées ──────────────────────────────────────────────────────────
  const fade        = useRef(new Animated.Value(0)).current;
  const scale       = useRef(new Animated.Value(0.94)).current;
  const orbPulse    = useRef(new Animated.Value(1)).current;
  const loaderWidth = useRef(new Animated.Value(0)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;
  const ringScale   = useRef(new Animated.Value(0.8)).current;

  const [fontsLoaded] = useFonts({ Sora_300Light, Sora_600SemiBold, Sora_800ExtraBold });

  useEffect(() => {
    // Entrée : fondu + légère mise à l'échelle
    Animated.parallel([
      Animated.timing(fade,  { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 9, tension: 60, useNativeDriver: true }),
    ]).start();

    // Pulsation douce de l'orbe
    Animated.loop(
      Animated.sequence([
        Animated.timing(orbPulse, { toValue: 1.05, duration: 1800, useNativeDriver: true }),
        Animated.timing(orbPulse, { toValue: 1,    duration: 1800, useNativeDriver: true }),
      ])
    ).start();

    // Anneau qui se dilate et disparaît
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(ringOpacity, { toValue: 1,   duration: 300,  useNativeDriver: true }),
          Animated.timing(ringScale,   { toValue: 1,   duration: 300,  useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(ringOpacity, { toValue: 0,    duration: 1400, useNativeDriver: true }),
          Animated.timing(ringScale,   { toValue: 1.35, duration: 1700, useNativeDriver: true }),
        ]),
        Animated.timing(ringScale, { toValue: 0.8, duration: 0, useNativeDriver: true }),
        Animated.delay(400),
      ])
    ).start();

    // Barre de progression (non-native car width n'est pas supporté par le driver natif)
    Animated.timing(loaderWidth, {
      toValue: width * 0.4,
      duration: 2600,
      delay: 300,
      useNativeDriver: false,
    }).start();

    // Redirection après 3.2s
    const t = setTimeout(() => router.replace('/(auth)/login'), 3200);
    return () => clearTimeout(t);
  }, []);

  if (!fontsLoaded) return null;

  // Couleurs adaptées au thème courant
  const orbColors: [string, string, string] = isDark
    ? ['#a78bfa', '#6366f1', '#4338ca']   // Violet → Indigo foncé (dark)
    : [theme.accent, theme.primary, theme.primaryDark]; // Rose → Indigo (light)

  const accentTRColor = isDark ? 'rgba(99,102,241,0.09)'  : 'rgba(99,102,241,0.06)';
  const accentBLColor = isDark ? 'rgba(167,139,250,0.07)' : 'rgba(236,72,153,0.05)';
  const cornerColor   = isDark ? 'rgba(99,102,241,0.4)'   : theme.primary + '55';
  const ringColor     = isDark ? 'rgba(99,102,241,0.5)'   : theme.primary + '60';

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      {/* ── Accents de fond — cercles flous très discrets ── */}
      <View style={[s.accentTR, { backgroundColor: accentTRColor }]} />
      <View style={[s.accentBL, { backgroundColor: accentBLColor }]} />

      {/* ── Coins de cadrage (style viseur tech) ── */}
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBR, { borderColor: cornerColor }]} />

      {/* ── Contenu central animé ── */}
      <Animated.View style={[s.center, { opacity: fade, transform: [{ scale }] }]}>

        {/* Orbe IA avec anneau pulsant */}
        <View style={s.orbArea}>
          {/* Anneau qui se dilate */}
          <Animated.View style={[s.ring, { opacity: ringOpacity, transform: [{ scale: ringScale }], borderColor: ringColor }]} />

          {/* Orbe principal avec viseur */}
          <Animated.View style={{ transform: [{ scale: orbPulse }] }}>
            <LinearGradient colors={orbColors} start={{ x: 0.2, y: 0 }} end={{ x: 1, y: 1 }} style={s.orb}>
              {/* Reflet glossy */}
              <View style={s.orbGloss} />
              {/* Croix de visée */}
              <View style={s.crossH} />
              <View style={s.crossV} />
              {/* Coins de visée */}
              <View style={[s.sight, s.sTL]} />
              <View style={[s.sight, s.sTR]} />
              <View style={[s.sight, s.sBL]} />
              <View style={[s.sight, s.sBR]} />
            </LinearGradient>
          </Animated.View>
        </View>

        {/* Nom de l'app */}
        <Text style={[s.logo, { color: theme.textPrimary }]}>
          Miroir <Text style={[s.logoAccent, { color: theme.primary }]}>IA</Text>
        </Text>

        {/* Tagline */}
        <Text style={[s.tagline, { color: theme.textSecondary }]}>
          Détection · Langue des signes · Traduction
        </Text>

        {/* Pills de fonctionnalités */}
        <View style={s.pills}>
          {['👁 Objet', '🤟 LSF', '🌐 Traduction'].map((label) => (
            <View key={label} style={[s.pill, { borderColor: theme.border, backgroundColor: theme.surface + '18' }]}>
              <Text style={[s.pillText, { color: theme.textSecondary }]}>{label}</Text>
            </View>
          ))}
        </View>

      </Animated.View>

      {/* ── Barre de chargement en bas ── */}
      <View style={[s.loaderTrack, { backgroundColor: theme.border }]}>
        <Animated.View style={[s.loaderFill, { width: loaderWidth, backgroundColor: theme.primary }]} />
      </View>

      {/* ── Mention ── */}
      <Text style={[s.footer, { color: theme.textSecondary + '55' }]}>Powered by AI</Text>

    </View>
  );
}

// ── Styles statiques (les couleurs dynamiques sont injectées inline) ──────────
const s = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Cercles flous décoratifs
  accentTR: { position: 'absolute', top: -80, right: -80, width: 220, height: 220, borderRadius: 110 },
  accentBL: { position: 'absolute', bottom: -80, left: -80, width: 200, height: 200, borderRadius: 100 },

  // Coins style HUD
  corner: { position: 'absolute', width: 16, height: 16 },
  cTL: { top: 44, left: 24, borderTopWidth: 1, borderLeftWidth: 1 },
  cTR: { top: 44, right: 24, borderTopWidth: 1, borderRightWidth: 1 },
  cBL: { bottom: 44, left: 24, borderBottomWidth: 1, borderLeftWidth: 1 },
  cBR: { bottom: 44, right: 24, borderBottomWidth: 1, borderRightWidth: 1 },

  center: { alignItems: 'center', paddingHorizontal: 32 },

  // Zone orbe
  orbArea: { width: ORB + 60, height: ORB + 60, alignItems: 'center', justifyContent: 'center', marginBottom: 32 },
  ring: { position: 'absolute', width: ORB + 60, height: ORB + 60, borderRadius: (ORB + 60) / 2, borderWidth: 1 },
  orb: {
    width: ORB, height: ORB, borderRadius: ORB / 2,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    shadowColor: '#6366f1', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 24, elevation: 16,
  },
  orbGloss: { position: 'absolute', top: '12%', left: '18%', width: '42%', height: '32%', borderRadius: 30, backgroundColor: 'rgba(255,255,255,0.16)', transform: [{ rotate: '-20deg' }] },

  // Viseur dans l'orbe
  crossH: { position: 'absolute', width: '55%', height: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  crossV: { position: 'absolute', height: '55%', width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  sight:  { position: 'absolute', width: 10, height: 10 },
  sTL: { top: 12, left: 12,    borderTopWidth: 1.5, borderLeftWidth: 1.5,  borderColor: 'rgba(255,255,255,0.6)' },
  sTR: { top: 12, right: 12,   borderTopWidth: 1.5, borderRightWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },
  sBL: { bottom: 12, left: 12,  borderBottomWidth: 1.5, borderLeftWidth: 1.5,  borderColor: 'rgba(255,255,255,0.6)' },
  sBR: { bottom: 12, right: 12, borderBottomWidth: 1.5, borderRightWidth: 1.5, borderColor: 'rgba(255,255,255,0.6)' },

  // Texte
  logo:        { fontFamily: 'Sora_800ExtraBold', fontSize: 46, letterSpacing: -1.5, marginBottom: 8 },
  logoAccent:  { fontFamily: 'Sora_800ExtraBold', fontSize: 46 },
  tagline:     { fontFamily: 'Sora_300Light', fontSize: 13, letterSpacing: 0.3, textAlign: 'center', marginBottom: 24 },

  // Pills
  pills:    { flexDirection: 'row', gap: 8 },
  pill:     { borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  pillText: { fontFamily: 'Sora_300Light', fontSize: 12 },

  // Loader
  loaderTrack: { position: 'absolute', bottom: 56, width: width * 0.4, height: 1.5, borderRadius: 2, overflow: 'hidden' },
  loaderFill:  { height: '100%', borderRadius: 2 },

  // Footer
  footer: { position: 'absolute', bottom: 28, fontFamily: 'Sora_300Light', fontSize: 11, letterSpacing: 1.5 },
});