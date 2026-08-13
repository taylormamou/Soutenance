// app/(app)/settings/appearance.tsx
import { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  ScrollView,
  Animated,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useAppSettings } from 'src/context/AppSettingsContext';
import { Alert } from 'react-native';

const { width } = Dimensions.get('window');

type ThemeMode = 'light' | 'dark' | 'system';

const THEME_OPTIONS: { id: ThemeMode; label: string; desc: string; icon: any; preview: [string, string] }[] = [
  { id: 'system', label: 'Auto', desc: 'Suit le téléphone', icon: 'phone-portrait-outline', preview: ['#6366F1', '#4338CA'] },
  { id: 'light', label: 'Clair', desc: 'Interface lumineuse', icon: 'sunny-outline', preview: ['#F8FAFC', '#E2E8F0'] },
  { id: 'dark', label: 'Sombre', desc: 'Réduit la fatigue', icon: 'moon-outline', preview: ['#0F172A', '#1E293B'] },
];

const ACCESSIBILITY = [
  { id: 'largeText', label: 'Texte plus grand', desc: 'Augmente la taille du texte', icon: 'text-outline' as const, color: '#6366F1' },
  { id: 'highContrast', label: 'Contraste élevé', desc: 'Améliore la lisibilité', icon: 'contrast-outline' as const, color: '#0EA5E9' },
  { id: 'reduceMotion', label: 'Réduire les animations', desc: 'Désactive les transitions', icon: 'flash-off-outline' as const, color: '#10B981' },
];

export default function AppearanceSettings() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { themeMode, setThemeMode } = useAppSettings(); // ← ON UTILISE LE CONTEXTE GLOBAL ICI !

  const fade = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(16)).current;

  // Animation de sélection du thème (petit rebond)
  const themeAnim = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light,
    Sora_400Regular,
    Sora_600SemiBold,
    Sora_800ExtraBold,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, friction: 10, tension: 65, useNativeDriver: true }),
    ]).start();
  }, []);

  const selectTheme = (mode: ThemeMode) => {
    setThemeMode(mode); // ← C'EST ICI QUE LE THÈME CHANGE GLOBALEMENT !
    
    // Petite animation de feedback
    Animated.spring(themeAnim, { toValue: 1, friction: 6, useNativeDriver: true }).start(() =>
      Animated.timing(themeAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start()
    );
  };

  if (!fontsLoaded) return null;

  const cardBg = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const glowColor = isDark ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.06)';
  const cornerColor = isDark ? 'rgba(99,102,241,0.4)' : theme.primary + '55';

  // Largeur de chaque carte thème (responsive)
  const CARD_W = (width - 40 - 16) / 3;

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      {/* Lueur */}
      <View style={[s.glow, { backgroundColor: glowColor }]} />

      {/* Coins HUD */}
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBR, { borderColor: cornerColor }]} />

      {/* Header */}
      <SafeAreaView>
        <View style={[s.header, { borderBottomColor: cardBorder }]}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Apparence</Text>
          <View style={{ width: 32 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>
          {/* Sélecteur thème — 3 cartes visuelles */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary }]}>Thème de l’interface</Text>
          <View style={s.themeRow}>
            {THEME_OPTIONS.map((opt) => {
              const active = themeMode === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  activeOpacity={0.85}
                  onPress={() => selectTheme(opt.id)}
                  style={[
                    s.themeCard,
                    { width: CARD_W, backgroundColor: cardBg, borderColor: cardBorder },
                    active && { borderColor: theme.primary, borderWidth: 2 },
                  ]}
                >
                  {/* Mini-preview */}
                  <LinearGradient colors={opt.preview} style={s.themePreview}>
                    <View style={[s.previewBar, { backgroundColor: 'rgba(255,255,255,0.3)' }]} />
                    <View style={[s.previewBar, { backgroundColor: 'rgba(255,255,255,0.15)', width: '60%' }]} />
                    <View style={[s.previewDot, { backgroundColor: 'rgba(255,255,255,0.5)' }]} />
                  </LinearGradient>

                  {/* Icône + label */}
                  <View style={s.themeCardBody}>
                    <Ionicons
                      name={opt.icon}
                      size={16}
                      color={active ? theme.primary : theme.textSecondary}
                    />
                    <Text style={[s.themeLabel, { color: active ? theme.primary : theme.textPrimary }]}>
                      {opt.label}
                    </Text>
                  </View>

                  {/* Badge actif */}
                  {active && (
                    <View style={[s.activeBadge, { backgroundColor: theme.primary }]}>
                      <Ionicons name="checkmark" size={10} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Description thème sélectionné */}
          <View style={[s.themeDesc, { backgroundColor: theme.primary + '10', borderColor: theme.primary + '25' }]}>
            <Ionicons
              name={THEME_OPTIONS.find(o => o.id === themeMode)!.icon}
              size={15}
              color={theme.primary}
            />
            <Text style={[s.themeDescTxt, { color: theme.primary }]}>
              {THEME_OPTIONS.find(o => o.id === themeMode)!.desc}
            </Text>
          </View>

          {/* Aperçu live */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary, marginTop: 8 }]}>Aperçu en direct</Text>
          <View style={[s.livePreview, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {/* Faux header */}
            <View style={[s.lpHeader, { borderBottomColor: cardBorder }]}>
              <View style={[s.lpDot, { backgroundColor: theme.primary }]} />
              <Text style={[s.lpHeaderTxt, { color: theme.textPrimary }]}>Miroir IA</Text>
            </View>

            {/* Faux contenu */}
            <View style={s.lpBody}>
              {/* Faux bouton CTA */}
              <LinearGradient
                colors={[theme.primary, theme.primaryDark]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.lpBtn}
              >
                <Ionicons name="eye-outline" size={14} color="#fff" />
                <Text style={s.lpBtnTxt}>Lancer la détection</Text>
              </LinearGradient>

              {/* Fausse carte */}
              <View style={[s.lpCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#F8FAFF', borderColor: cardBorder }]}>
                <View style={[s.lpCardIco, { backgroundColor: theme.primary + '18' }]}>
                  <Ionicons name="hand-left-outline" size={14} color={theme.primary} />
                </View>
                <View>
                  <Text style={[s.lpCardTitle, { color: theme.textPrimary }]}>Langue des signes</Text>
                  <Text style={[s.lpCardSub, { color: theme.textSecondary }]}>LSF • MediaPipe</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Accessibilité */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary, marginTop: 8 }]}>Accessibilité</Text>
          <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {ACCESSIBILITY.map((item, i) => (
              <View
                key={item.id}
                style={[
                  s.toggleRow,
                  i > 0 && { borderTopWidth: 1, borderTopColor: cardBorder },
                ]}
              >
                <View style={[s.toggleIco, { backgroundColor: item.color + '18' }]}>
                  <Ionicons name={item.icon} size={18} color={item.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[s.toggleLabel, { color: theme.textPrimary }]}>{item.label}</Text>
                  <Text style={[s.toggleDesc, { color: theme.textSecondary }]}>{item.desc}</Text>
                </View>
                <Switch
                  value={false} // À connecter plus tard à un état global d'accessibilité
                  onValueChange={() => Alert.alert('Option', 'À implémenter globalement')}
                  trackColor={{ false: cardBorder, true: item.color + '80' }}
                  thumbColor={false ? item.color : isDark ? '#4A5568' : '#CBD5E1'}
                />
              </View>
            ))}
          </View>

          {/* Note finale */}
          <View style={[s.note, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <Ionicons name="information-circle-outline" size={15} color={theme.textSecondary} />
            <Text style={[s.noteTxt, { color: theme.textSecondary }]}>
              Les options d'accessibilité s'appliquent à toute l'application immédiatement.
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// ── Styles (inchangés) ────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1 },
  glow: { position: 'absolute', top: -60, right: -60, width: 220, height: 220, borderRadius: 110 },
  corner: { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL: { top: 48, left: 24, borderTopWidth: 1, borderLeftWidth: 1 },
  cTR: { top: 48, right: 24, borderTopWidth: 1, borderRightWidth: 1 },
  cBL: { bottom: 32, left: 24, borderBottomWidth: 1, borderLeftWidth: 1 },
  cBR: { bottom: 32, right: 24, borderBottomWidth: 1, borderRightWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontFamily: 'Sora_800ExtraBold', fontSize: 20, letterSpacing: -0.5, textAlign: 'center' },
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100 },
  sectionLabel: { fontFamily: 'Sora_400Regular', fontSize: 12, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: 14 },
  themeRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  themeCard: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  themePreview: { height: 72, padding: 10, gap: 6, justifyContent: 'center' },
  previewBar: { height: 5, borderRadius: 3, width: '80%' },
  previewDot: { width: 20, height: 20, borderRadius: 6, marginTop: 4 },
  themeCardBody: { flexDirection: 'row', alignItems: 'center', gap: 5, padding: 10, paddingTop: 8 },
  themeLabel: { fontFamily: 'Sora_600SemiBold', fontSize: 12 },
  activeBadge: { position: 'absolute', top: 8, right: 8, width: 18, height: 18, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  themeDesc: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, marginBottom: 28 },
  themeDescTxt: { fontFamily: 'Sora_400Regular', fontSize: 13 },
  livePreview: { borderWidth: 1, borderRadius: 18, overflow: 'hidden', marginBottom: 28 },
  lpHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: 1 },
  lpDot: { width: 8, height: 8, borderRadius: 4 },
  lpHeaderTxt: { fontFamily: 'Sora_800ExtraBold', fontSize: 14 },
  lpBody: { padding: 14, gap: 10 },
  lpBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 12 },
  lpBtnTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 13, color: '#fff' },
  lpCard: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 12, padding: 12 },
  lpCardIco: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  lpCardTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 13 },
  lpCardSub: { fontFamily: 'Sora_300Light', fontSize: 11, marginTop: 1 },
  card: { borderWidth: 1, borderRadius: 18, overflow: 'hidden', marginBottom: 16 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 16 },
  toggleIco: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  toggleLabel: { fontFamily: 'Sora_600SemiBold', fontSize: 14 },
  toggleDesc: { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 1 },
  note: { flexDirection: 'row', gap: 10, borderWidth: 1, borderRadius: 14, padding: 14 },
  noteTxt: { fontFamily: 'Sora_300Light', fontSize: 12, lineHeight: 18, flex: 1 },
});