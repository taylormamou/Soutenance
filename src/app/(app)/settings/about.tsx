// app/(app)/settings/about.tsx
import { useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Linking, Alert, Animated, SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';

const LINKS = [
  { icon: 'globe-outline'   as const, label: 'Site officiel',        url: 'https://miroir-ia.com',            color: '#6366F1' },
  { icon: 'logo-github'     as const, label: 'Code source (GitHub)', url: 'https://github.com/miroir-ia',     color: '#0EA5E9' },
  { icon: 'mail-outline'    as const, label: 'Contact support',      url: 'mailto:support@miroir.ia',         color: '#10B981' },
  { icon: 'shield-outline'  as const, label: 'Politique de confidentialité', url: 'https://miroir-ia.com/privacy', color: '#EC4899' },
];

const CREDITS = [
  { icon: 'phone-portrait-outline' as const, label: 'Expo & React Native',     color: '#6366F1' },
  { icon: 'eye-outline'            as const, label: 'Vision Camera & YOLO',    color: '#0EA5E9' },
  { icon: 'hand-left-outline'      as const, label: 'MediaPipe (LSF)',          color: '#10B981' },
  { icon: 'server-outline'         as const, label: 'FastAPI & PostgreSQL',     color: '#F59E0B' },
  { icon: 'text-outline'           as const, label: 'Polices Sora (Google)',    color: '#EC4899' },
  { icon: 'apps-outline'           as const, label: 'Ionicons',                 color: '#8B5CF6' },
];

export default function AboutScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const fade   = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(16)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade,   { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, friction: 10, tension: 65, useNativeDriver: true }),
    ]).start();
  }, []);

  const openLink = (url: string) =>
    Linking.openURL(url).catch(() => Alert.alert('Erreur', 'Impossible d\'ouvrir le lien'));

  if (!fontsLoaded) return null;

  const cardBg     = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const glowColor  = isDark ? 'rgba(99,102,241,0.08)'  : 'rgba(99,102,241,0.05)';
  const cornerColor= isDark ? 'rgba(99,102,241,0.4)'   : theme.primary + '55';

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <View style={[s.glow, { backgroundColor: glowColor }]} />
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />

      <SafeAreaView>
        <View style={[s.header, { borderBottomColor: cardBorder }]}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: theme.textPrimary }]}>À propos</Text>
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>

          {/* ── Hero app ── */}
          <View style={[s.heroCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <LinearGradient colors={[theme.primary, theme.accent]} style={s.heroIco}>
              <Text style={s.heroIcoTxt}>✦</Text>
            </LinearGradient>
            <View style={{ flex: 1, marginLeft: 16 }}>
              <Text style={[s.heroName,    { color: theme.textPrimary }]}>Miroir IA</Text>
              <Text style={[s.heroVersion, { color: theme.textSecondary }]}>Version 1.0.0 • Mars 2026</Text>
            </View>
            <View style={[s.heroBadge, { backgroundColor: theme.success + '18', borderColor: theme.success + '35' }]}>
              <View style={[s.heroDot, { backgroundColor: theme.success }]} />
              <Text style={[s.heroBadgeTxt, { color: theme.success }]}>Stable</Text>
            </View>
          </View>

          {/* ── Description ── */}
          <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <Text style={[s.cardTitle, { color: theme.textPrimary }]}>Notre mission</Text>
            <Text style={[s.cardDesc, { color: theme.textSecondary }]}>
              Miroir IA aide à détecter les objets et traduire la langue des signes (LSF) en temps réel grâce à l'intelligence artificielle — pour une communication plus inclusive au quotidien.
            </Text>
            <Text style={[s.cardDesc, { color: theme.textSecondary, marginTop: 10 }]}>
              Développée avec passion au Cameroun 🇨🇲 pour le monde entier.
            </Text>

            {/* Stats app */}
            <View style={s.statsRow}>
              {[
                { label: 'Utilisateurs', value: '2K+' },
                { label: 'Détections',   value: '50K+' },
                { label: 'Langues',      value: '12'   },
              ].map(stat => (
                <View key={stat.label} style={[s.statBox, { backgroundColor: theme.primary + '10', borderColor: theme.primary + '25' }]}>
                  <Text style={[s.statVal, { color: theme.primary }]}>{stat.value}</Text>
                  <Text style={[s.statLbl, { color: theme.textSecondary }]}>{stat.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* ── Liens ── */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary }]}>Liens</Text>
          <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {LINKS.map((link, i) => (
              <TouchableOpacity
                key={link.label}
                activeOpacity={0.8}
                onPress={() => openLink(link.url)}
                style={[
                  s.linkRow,
                  i > 0 && { borderTopWidth: 1, borderTopColor: cardBorder },
                ]}
              >
                <View style={[s.linkIco, { backgroundColor: link.color + '18' }]}>
                  <Ionicons name={link.icon} size={18} color={link.color} />
                </View>
                <Text style={[s.linkLabel, { color: theme.textPrimary }]}>{link.label}</Text>
                <Ionicons name="open-outline" size={15} color={theme.textSecondary + '70'} />
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Crédits ── */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary }]}>Construit avec</Text>
          <View style={s.creditsGrid}>
            {CREDITS.map(c => (
              <View key={c.label} style={[s.creditChip, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                <View style={[s.creditIco, { backgroundColor: c.color + '18' }]}>
                  <Ionicons name={c.icon} size={14} color={c.color} />
                </View>
                <Text style={[s.creditTxt, { color: theme.textPrimary }]}>{c.label}</Text>
              </View>
            ))}
          </View>

          {/* Footer */}
          <Text style={[s.footer, { color: theme.textSecondary + '60' }]}>
            Fait avec ❤️ • Miroir IA © 2026
          </Text>

        </Animated.View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:    { flex: 1 },
  glow:    { position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: 100 },
  corner:  { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL:     { top: 48, left: 24,  borderTopWidth: 1, borderLeftWidth: 1  },
  cTR:     { top: 48, right: 24, borderTopWidth: 1, borderRightWidth: 1 },
  header:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn: { padding: 4, marginRight: 8 },
  headerTitle: { fontFamily: 'Sora_800ExtraBold', fontSize: 22, letterSpacing: -0.5 },
  scroll:  { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100 },
  sectionLabel: { fontFamily: 'Sora_400Regular', fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 12, marginTop: 4 },
  heroCard:    { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 16 },
  heroIco:     { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  heroIcoTxt:  { fontSize: 24, color: '#fff' },
  heroName:    { fontFamily: 'Sora_800ExtraBold', fontSize: 20, letterSpacing: -0.5 },
  heroVersion: { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 2 },
  heroBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  heroDot:     { width: 6, height: 6, borderRadius: 3 },
  heroBadgeTxt:{ fontFamily: 'Sora_600SemiBold', fontSize: 11 },
  card:        { borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 16 },
  cardTitle:   { fontFamily: 'Sora_600SemiBold', fontSize: 16, marginBottom: 10 },
  cardDesc:    { fontFamily: 'Sora_300Light', fontSize: 14, lineHeight: 22 },
  statsRow:    { flexDirection: 'row', gap: 8, marginTop: 16 },
  statBox:     { flex: 1, alignItems: 'center', borderWidth: 1, borderRadius: 12, paddingVertical: 10 },
  statVal:     { fontFamily: 'Sora_800ExtraBold', fontSize: 18 },
  statLbl:     { fontFamily: 'Sora_300Light', fontSize: 11, marginTop: 2 },
  linkRow:     { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, paddingHorizontal: 4 },
  linkIco:     { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  linkLabel:   { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15 },
  creditsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  creditChip:  { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  creditIco:   { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  creditTxt:   { fontFamily: 'Sora_400Regular', fontSize: 13 },
  footer:      { fontFamily: 'Sora_300Light', fontSize: 12, textAlign: 'center' },
});