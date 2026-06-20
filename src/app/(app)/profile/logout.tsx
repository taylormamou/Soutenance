// app/(app)/logout.tsx
import { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';

const { width } = Dimensions.get('window');

export default function LogoutScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  // ── Animations ───────────────────────────────────────────────────────────────
  const fade       = useRef(new Animated.Value(0)).current;
  const slideY     = useRef(new Animated.Value(30)).current;
  const iconScale  = useRef(new Animated.Value(0)).current;
  const ringScale  = useRef(new Animated.Value(0.7)).current;
  const ringOpacity= useRef(new Animated.Value(0)).current;
  const pulse      = useRef(new Animated.Value(1)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    // Contenu — fondu + slide
    Animated.parallel([
      Animated.timing(fade,   { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, friction: 10, tension: 60, useNativeDriver: true }),
    ]).start();

    // Icône — rebond avec délai
    Animated.sequence([
      Animated.delay(200),
      Animated.spring(iconScale, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
    ]).start();

    // Anneau qui se dilate
    Animated.sequence([
      Animated.delay(400),
      Animated.parallel([
        Animated.timing(ringOpacity, { toValue: 1,   duration: 300, useNativeDriver: true }),
        Animated.spring(ringScale,   { toValue: 1,   friction: 7,   useNativeDriver: true }),
      ]),
      Animated.timing(ringOpacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
    ]).start();

    // Pulsation continue de l'icône
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.06, duration: 1600, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1,    duration: 1600, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  if (!fontsLoaded) return null;

  // ── Couleurs dynamiques ───────────────────────────────────────────────────────
  const cardBg     = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const glowColor  = isDark ? 'rgba(239,68,68,0.1)'   : 'rgba(239,68,68,0.06)';
  const cornerColor= isDark ? 'rgba(239,68,68,0.35)'  : theme.error + '45';
  const iconBg     = isDark ? 'rgba(239,68,68,0.15)'  : 'rgba(239,68,68,0.08)';

  const ICON_SIZE = 100;
  const RING_SIZE = ICON_SIZE + 48;

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      {/* Lueur rouge en fond */}
      <View style={[s.glow, { backgroundColor: glowColor }]} />

      {/* Accent top-right */}
      <View style={[s.accentTR, { backgroundColor: isDark ? 'rgba(99,102,241,0.06)' : 'rgba(99,102,241,0.04)' }]} />

      {/* Coins HUD — rouge pour matcher l'action destructive */}
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBR, { borderColor: cornerColor }]} />

      <Animated.View style={[s.content, { opacity: fade, transform: [{ translateY: slideY }] }]}>

        {/* ── Zone icône avec anneau ── */}
        <View style={[s.iconArea, { width: RING_SIZE, height: RING_SIZE }]}>
          {/* Anneau pulsant */}
          <Animated.View style={[
            s.ring,
            {
              width: RING_SIZE, height: RING_SIZE,
              borderRadius: RING_SIZE / 2,
              borderColor: theme.error,
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]} />

          {/* Cercle icône */}
          <Animated.View style={{ transform: [{ scale: pulse }] }}>
            <View style={[
              s.iconCircle,
              {
                width: ICON_SIZE, height: ICON_SIZE,
                borderRadius: ICON_SIZE / 2,
                backgroundColor: iconBg,
                borderColor: theme.error + '30',
              },
            ]}>
              <Animated.View style={{ transform: [{ scale: iconScale }] }}>
                <Ionicons name="log-out-outline" size={44} color={theme.error} />
              </Animated.View>
            </View>
          </Animated.View>
        </View>

        {/* ── Texte ── */}
        <Text style={[s.title, { color: theme.textPrimary }]}>
          Déjà partant ?
        </Text>
        <Text style={[s.message, { color: theme.textSecondary }]}>
          Tu vas être déconnecté de ton compte Miroir IA.{'\n'}
          Tes données restent en sécurité.
        </Text>

        {/* ── Infos compte ── */}
        <View style={[s.accountCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
          <LinearGradient colors={[theme.primary, theme.accent]} style={s.accountAvatar}>
            <Text style={s.accountAvatarTxt}>D</Text>
          </LinearGradient>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={[s.accountName,  { color: theme.textPrimary }]}>Divine</Text>
            <Text style={[s.accountEmail, { color: theme.textSecondary }]}>divine@miroir.ia</Text>
          </View>
          {/* Badge connecté */}
          <View style={[s.connectedBadge, { backgroundColor: theme.success + '18', borderColor: theme.success + '35' }]}>
            <View style={[s.connectedDot, { backgroundColor: theme.success }]} />
            <Text style={[s.connectedTxt, { color: theme.success }]}>Connecté</Text>
          </View>
        </View>

        {/* ── Bouton déconnexion ── */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => {
            // 👉 await supabase.auth.signOut();
            // 👉 clearStorage(); resetContext();
            router.replace('/(auth)/login');
          }}
          style={s.logoutWrap}
        >
          <LinearGradient
            colors={[theme.error, '#B91C1C']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={s.logoutBtn}
          >
            <Ionicons name="log-out-outline" size={20} color="#fff" />
            <Text style={s.logoutTxt}>Se déconnecter</Text>
          </LinearGradient>
        </TouchableOpacity>

        {/* ── Annuler ── */}
        <TouchableOpacity
          onPress={() => router.back()}
          activeOpacity={0.75}
          style={[s.cancelBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
        >
          <Text style={[s.cancelTxt, { color: theme.textSecondary }]}>Annuler</Text>
        </TouchableOpacity>

        {/* Mention sécurité */}
        <View style={s.securityRow}>
          <Ionicons name="shield-checkmark-outline" size={13} color={theme.textSecondary + '80'} />
          <Text style={[s.securityTxt, { color: theme.textSecondary + '80' }]}>
            Tes données sont chiffrées et protégées
          </Text>
        </View>

      </Animated.View>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  // Fonds décoratifs
  glow:     { position: 'absolute', bottom: -80, alignSelf: 'center', width: 280, height: 280, borderRadius: 140 },
  accentTR: { position: 'absolute', top: -60, right: -60, width: 180, height: 180, borderRadius: 90 },

  // Coins HUD
  corner: { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL:    { top: 48, left: 24,  borderTopWidth: 1,    borderLeftWidth: 1  },
  cTR:    { top: 48, right: 24, borderTopWidth: 1,    borderRightWidth: 1 },
  cBL:    { bottom: 48, left: 24,  borderBottomWidth: 1, borderLeftWidth: 1  },
  cBR:    { bottom: 48, right: 24, borderBottomWidth: 1, borderRightWidth: 1 },

  content: { alignItems: 'center', paddingHorizontal: 28, width: '100%' },

  // Icône
  iconArea:   { alignItems: 'center', justifyContent: 'center', marginBottom: 32 },
  ring:       { position: 'absolute', borderWidth: 1 },
  iconCircle: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },

  // Texte
  title:   { fontFamily: 'Sora_800ExtraBold', fontSize: 30, letterSpacing: -0.8, textAlign: 'center', marginBottom: 12 },
  message: { fontFamily: 'Sora_300Light', fontSize: 15, textAlign: 'center', lineHeight: 24, marginBottom: 28 },

  // Card compte
  accountCard:      { flexDirection: 'row', alignItems: 'center', width: '100%', borderWidth: 1, borderRadius: 18, padding: 14, marginBottom: 28 },
  accountAvatar:    { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  accountAvatarTxt: { fontFamily: 'Sora_800ExtraBold', fontSize: 17, color: '#fff' },
  accountName:      { fontFamily: 'Sora_600SemiBold', fontSize: 15 },
  accountEmail:     { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 2 },
  connectedBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  connectedDot:     { width: 6, height: 6, borderRadius: 3 },
  connectedTxt:     { fontFamily: 'Sora_600SemiBold', fontSize: 11 },

  // Bouton déconnexion
  logoutWrap: { width: '100%', marginBottom: 12 },
  logoutBtn:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16, borderRadius: 15 },
  logoutTxt:  { fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },

  // Annuler
  cancelBtn:  { width: '100%', alignItems: 'center', borderWidth: 1, borderRadius: 15, paddingVertical: 14, marginBottom: 24 },
  cancelTxt:  { fontFamily: 'Sora_600SemiBold', fontSize: 15 },

  // Sécurité
  securityRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  securityTxt: { fontFamily: 'Sora_300Light', fontSize: 12 },
});