// app/(app)/settings/language.tsx
import { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useAppSettings } from 'src/context/AppSettingsContext';
import { useTranslation } from 'react-i18next';

const LANGUAGES = [
  { code: 'fr', nameKey: 'french', flag: '🇫🇷', regionKey: 'europe_africa_fr', available: true },
  { code: 'en', nameKey: 'english', flag: '🇬🇧', regionKey: 'international', available: true },
  { code: 'lg', nameKey: 'lingala', flag: '🇨🇩', regionKey: 'central_africa', available: false },
  { code: 'ew', nameKey: 'ewondo', flag: '🇨🇲', regionKey: 'cameroon', available: false },
  { code: 'pc', nameKey: 'pidgin', flag: '🇨🇲', regionKey: 'cameroon_nigeria', available: false },
];

export default function LanguageSettings() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { language, setLanguage } = useAppSettings();
  const { t } = useTranslation(); // ← HOOK PRINCIPAL pour traduire

  const fade = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(16)).current;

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

  // ── Changement de langue avec feedback ──────────────────────────────────────
  const handleSelectLanguage = async (code: string) => {
    const selectedLang = LANGUAGES.find(l => l.code === code);
    if (!selectedLang?.available) {
      Alert.alert(t('coming_soon'), t('language_coming_soon'));
      return;
    }

    await setLanguage(code);

    Alert.alert(
      t('language_changed'),
      t('language_changed_to', { name: t(selectedLang.nameKey) })
    );
  };

  if (!fontsLoaded) return null;

  const cardBg = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const glowColor = isDark ? 'rgba(99,102,241,0.08)' : 'rgba(99,102,241,0.05)';
  const cornerColor = isDark ? 'rgba(99,102,241,0.4)' : theme.primary + '55';
  const disabledBg = isDark ? 'rgba(255,255,255,0.02)' : '#F8FAFC';

  const available = LANGUAGES.filter(l => l.available);
  const coming = LANGUAGES.filter(l => !l.available);

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <View style={[s.glow, { backgroundColor: glowColor }]} />
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />

      {/* Header */}
      <SafeAreaView>
        <View style={[s.header, { borderBottomColor: cardBorder }]}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: theme.textPrimary }]}>{t('language')}</Text>
          <View style={{ width: 32 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>
          {/* Bandeau */}
          <LinearGradient
            colors={isDark ? ['rgba(99,102,241,0.2)', 'transparent'] : ['#EEF2FF', '#F8FAFF']}
            style={[s.banner, { borderColor: theme.primary + '30' }]}
          >
            <Text style={{ fontSize: 28 }}>🌍</Text>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={[s.bannerTitle, { color: theme.textPrimary }]}>{t('language_interface')}</Text>
              <Text style={[s.bannerDesc, { color: theme.textSecondary }]}>
                {t('choose_language')}
              </Text>
            </View>
          </LinearGradient>

          {/* Langues disponibles */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary }]}>{t('available')}</Text>
          <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {available.map((lang) => {
              const isSelected = language === lang.code;
              return (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    s.langRow,
                    lang !== available[available.length - 1] && { borderBottomWidth: 1, borderBottomColor: cardBorder },
                    isSelected && { backgroundColor: theme.primary + '10' },
                  ]}
                  onPress={() => handleSelectLanguage(lang.code)}
                  activeOpacity={0.8}
                >
                  <Text style={s.langFlag}>{lang.flag}</Text>
                  <View style={{ flex: 1, marginLeft: 14 }}>
                    <Text style={[s.langName, { color: theme.textPrimary }]}>{t(lang.nameKey)}</Text>
                    <Text style={[s.langRegion, { color: theme.textSecondary }]}>{t(lang.regionKey)}</Text>
                  </View>
                  {isSelected ? (
                    <LinearGradient colors={[theme.primary, theme.primaryDark]} style={s.checkCircle}>
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    </LinearGradient>
                  ) : (
                    <View style={[s.emptyCircle, { borderColor: cardBorder }]} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Langues à venir */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary, marginTop: 8 }]}>{t('coming_soon')}</Text>
          <View style={[s.card, { backgroundColor: disabledBg, borderColor: cardBorder }]}>
            {coming.map((lang, i) => (
              <View
                key={lang.code}
                style={[
                  s.langRow,
                  i < coming.length - 1 && { borderBottomWidth: 1, borderBottomColor: cardBorder },
                  { opacity: 0.5 },
                ]}
              >
                <Text style={s.langFlag}>{lang.flag}</Text>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={[s.langName, { color: theme.textPrimary }]}>{t(lang.nameKey)}</Text>
                  <Text style={[s.langRegion, { color: theme.textSecondary }]}>{t(lang.regionKey)}</Text>
                </View>
                <View style={[s.comingSoon, { backgroundColor: theme.primary + '15', borderColor: theme.primary + '30' }]}>
                  <Text style={[s.comingSoonTxt, { color: theme.primary }]}>{t('soon')}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* Note */}
          <View style={[s.note, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <Ionicons name="information-circle-outline" size={16} color={theme.textSecondary} />
            <Text style={[s.noteTxt, { color: theme.textSecondary }]}>
              {t('local_languages_note')}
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
  glow: { position: 'absolute', top: -80, right: -60, width: 200, height: 200, borderRadius: 100 },
  corner: { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL: { top: 48, left: 24, borderTopWidth: 1, borderLeftWidth: 1 },
  cTR: { top: 48, right: 24, borderTopWidth: 1, borderRightWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn: { padding: 4 },
  headerTitle: { flex: 1, fontFamily: 'Sora_800ExtraBold', fontSize: 20, letterSpacing: -0.5, textAlign: 'center' },
  scroll: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100 },
  banner: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 28 },
  bannerTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 14, marginBottom: 3 },
  bannerDesc: { fontFamily: 'Sora_300Light', fontSize: 12, lineHeight: 17 },
  sectionLabel: { fontFamily: 'Sora_400Regular', fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 10 },
  card: { borderWidth: 1, borderRadius: 18, overflow: 'hidden', marginBottom: 12 },
  langRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  langFlag: { fontSize: 28 },
  langName: { fontFamily: 'Sora_600SemiBold', fontSize: 15 },
  langRegion: { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 2 },
  checkCircle: { width: 26, height: 26, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  emptyCircle: { width: 26, height: 26, borderRadius: 8, borderWidth: 1.5 },
  comingSoon: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  comingSoonTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 11 },
  note: { flexDirection: 'row', gap: 10, borderWidth: 1, borderRadius: 14, padding: 14 },
  noteTxt: { fontFamily: 'Sora_300Light', fontSize: 12, lineHeight: 18, flex: 1 },
});