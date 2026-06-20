// app/(app)/settings/index.tsx
import { useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Animated, SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme'; // ✅ theme vient d'ici

// ── Sections des réglages ─────────────────────────────────────────────────────
const SECTIONS = [
  {
    icon:  'moon-outline'               as const,
    label: 'Apparence',
    desc:  'Thème sombre, taille du texte...',
    route: '/(app)/settings/appearance',
    color: '#6366F1',
  },
  {
    icon:  'language-outline'           as const,
    label: 'Langue',
    desc:  'Français (par défaut)',
    route: '/(app)/settings/language',
    color: '#0EA5E9',
  },
  {
    icon:  'shield-checkmark-outline'   as const,
    label: 'Confidentialité & Sécurité',
    desc:  'Données, permissions, sécurité',
    route: '/(app)/settings/privacy',
    color: '#10B981',
  },
  {
    icon:  'help-circle-outline'        as const,
    label: 'Aide & Support',
    desc:  'FAQ, tutoriels, contact',
    route: '/(app)/settings/help',
    color: '#F59E0B',
  },
  {
    icon:  'information-circle-outline' as const,
    label: 'À propos',
    desc:  'Version 1.0.0 • Miroir IA',
    route: '/(app)/settings/about',
    color: '#EC4899',
  },
];

export default function SettingsScreen() {
  const router = useRouter();

  // ✅ useTheme fournit theme + isDark
  // Si tu as un AppSettingsContext, il gère d'autres états (themeMode, fontSize...)
  // mais theme lui-même vient toujours de useTheme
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

  if (!fontsLoaded) return null;

  // ── Couleurs dynamiques ───────────────────────────────────────────────────────
  const cardBg     = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const glowColor  = isDark ? 'rgba(99,102,241,0.08)'  : 'rgba(99,102,241,0.05)';

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      {/* Lueur décorative */}
      <View style={[s.glow, { backgroundColor: glowColor }]} />

      {/* Coins HUD */}
      <View style={[s.corner, s.cTL, { borderColor: isDark ? 'rgba(99,102,241,0.4)' : theme.primary + '55' }]} />
      <View style={[s.corner, s.cTR, { borderColor: isDark ? 'rgba(99,102,241,0.4)' : theme.primary + '55' }]} />

      {/* ── Header ── */}
      <SafeAreaView>
        <View style={[s.header, { borderBottomColor: cardBorder }]}>
          <View>
            <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Réglages</Text>
            <Text style={[s.headerSub,   { color: theme.textSecondary }]}>
              Personnalise ton expérience
            </Text>
          </View>
          {/* Avatar */}
          <LinearGradient colors={[theme.primary, theme.accent]} style={s.avatar} >
            <Text style={s.avatarTxt} onPress={() => router.push('/(app)/profile' as any)}>D</Text>
          </LinearGradient>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>

          {/* ── Profil rapide ── */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => router.push('/(app)/profile' as any)}
            style={[s.profileCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
          >
            <LinearGradient colors={[theme.primary, theme.accent]} style={s.profileAvatar}>
              <Text style={s.profileAvatarTxt}>D</Text>
            </LinearGradient>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={[s.profileName,  { color: theme.textPrimary }]}>Divine</Text>
              <Text style={[s.profileEmail, { color: theme.textSecondary }]}>divine@miroir.ia</Text>
            </View>
            <View style={[s.profileBadge, { backgroundColor: theme.primary + '18', borderColor: theme.primary + '30' }]}>
              <Text style={[s.profileBadgeTxt, { color: theme.primary }]}>Apprenant LSF</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} style={{ marginLeft: 8 }} />
          </TouchableOpacity>

          {/* ── Titre section ── */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary }]}>Préférences</Text>

          {/* ── Items ── */}
          <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {SECTIONS.map((item, index) => (
              <TouchableOpacity
                key={item.label}
                activeOpacity={0.75}
                onPress={() => router.push(item.route as any)}
                style={[
                  s.item,
                  index < SECTIONS.length - 1 && { borderBottomWidth: 1, borderBottomColor: cardBorder },
                ]}
              >
                {/* Icône colorée */}
                <View style={[s.itemIco, { backgroundColor: item.color + '18' }]}>
                  <Ionicons name={item.icon} size={20} color={item.color} />
                </View>

                {/* Texte */}
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={[s.itemLabel, { color: theme.textPrimary }]}>{item.label}</Text>
                  <Text style={[s.itemDesc,  { color: theme.textSecondary }]}>{item.desc}</Text>
                </View>

                <Ionicons name="chevron-forward" size={16} color={theme.textSecondary + '80'} />
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Déconnexion ── */}
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => router.push('/(app)/profile/logout' as any)}
            style={[s.logout, { backgroundColor: theme.error + '12', borderColor: theme.error + '30' }]}
          >
            <Ionicons name="log-out-outline" size={20} color={theme.error} />
            <Text style={[s.logoutTxt, { color: theme.error }]}>Se déconnecter</Text>
          </TouchableOpacity>

          {/* ── Version ── */}
          <Text style={[s.version, { color: theme.textSecondary + '60' }]}>
            Miroir IA • Version 1.0.0
          </Text>

        </Animated.View>
      </ScrollView>
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1 },
  glow: { position: 'absolute', top: -80, right: -80, width: 220, height: 220, borderRadius: 110 },

  // Coins HUD
  corner: { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL:    { top: 48, left: 24, borderTopWidth: 1, borderLeftWidth: 1 },
  cTR:    { top: 48, right: 24, borderTopWidth: 1, borderRightWidth: 1 },

  // Header
  header:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1 },
  headerTitle: { fontFamily: 'Sora_800ExtraBold', fontSize: 26, letterSpacing: -0.6 },
  headerSub:   { fontFamily: 'Sora_300Light', fontSize: 13, marginTop: 2 },
  avatar:      { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  avatarTxt:   { fontFamily: 'Sora_800ExtraBold', fontSize: 16, color: '#fff' },

  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100 },

  // Profil card
  profileCard:      { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 28 },
  profileAvatar:    { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  profileAvatarTxt: { fontFamily: 'Sora_800ExtraBold', fontSize: 18, color: '#fff' },
  profileName:      { fontFamily: 'Sora_600SemiBold', fontSize: 15, marginBottom: 2 },
  profileEmail:     { fontFamily: 'Sora_300Light', fontSize: 12 },
  profileBadge:     { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4 },
  profileBadgeTxt:  { fontFamily: 'Sora_600SemiBold', fontSize: 11 },

  // Label section
  sectionLabel: { fontFamily: 'Sora_400Regular', fontSize: 12, letterSpacing: 0.5, marginBottom: 12, textTransform: 'uppercase' },

  // Card items
  card:    { borderWidth: 1, borderRadius: 18, overflow: 'hidden', marginBottom: 24 },
  item:    { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 },
  itemIco: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  itemLabel:{ fontFamily: 'Sora_600SemiBold', fontSize: 15 },
  itemDesc: { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 2 },

  // Déconnexion
  logout:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderWidth: 1, borderRadius: 16, paddingVertical: 15, marginBottom: 20 },
  logoutTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 15 },

  // Version
  version: { fontFamily: 'Sora_300Light', fontSize: 12, textAlign: 'center' },
});