// app/(app)/search/index.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Animated, SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';

// ── Config icône/couleur par type de résultat ─────────────────────────────────
const TYPE_CONFIG: Record<string, { icon: any; color: string }> = {
  'LSF':    { icon: 'hand-left-outline', color: '#0EA5E9' },
  'Objet':  { icon: 'eye-outline',       color: '#6366F1' },
  'Guide':  { icon: 'book-outline',      color: '#10B981' },
};

const SUGGESTIONS = [
  { label: 'Signe "merci" en LSF',              icon: 'hand-left-outline' as const, color: '#0EA5E9' },
  { label: 'Comment détecter une bouteille ?',   icon: 'eye-outline'       as const, color: '#6366F1' },
  { label: 'Traduire "bonjour" en signes',       icon: 'language-outline'  as const, color: '#EC4899' },
  { label: 'Tutoriel mode miroir',               icon: 'videocam-outline'  as const, color: '#F59E0B' },
  { label: 'Objets du quotidien',                icon: 'cube-outline'      as const, color: '#10B981' },
];

const RESULTS = [
  { id: '1', title: 'Signe "merci"',          type: 'LSF',   desc: 'Vidéo et explication détaillée du signe', route: '/(app)/mirror' },
  { id: '2', title: 'Détection bouteille',    type: 'Objet', desc: 'YOLO détecte les bouteilles en temps réel', route: '/(app)/scan' },
  { id: '3', title: 'Tutoriel débutant LSF',  type: 'Guide', desc: 'Les 10 premiers signes à apprendre',       route: '/(app)/settings/help' },
];

export default function SearchScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const [query,   setQuery]   = useState('');
  const [results, setResults] = useState<typeof RESULTS>([]);

  const fade    = useRef(new Animated.Value(0)).current;
  const slideY  = useRef(new Animated.Value(12)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade,   { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, friction: 10, tension: 65, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleSearch = (text: string) => {
    setQuery(text);
    setResults(
      text.length > 1
        ? RESULTS.filter(r =>
            r.title.toLowerCase().includes(text.toLowerCase()) ||
            r.desc.toLowerCase().includes(text.toLowerCase())
          )
        : []
    );
  };

  if (!fontsLoaded) return null;

  const cardBg     = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const inputBg    = isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9';
  const glowColor  = isDark ? 'rgba(99,102,241,0.08)'  : 'rgba(99,102,241,0.05)';

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <View style={[s.glow, { backgroundColor: glowColor }]} />

      {/* Header */}
      <SafeAreaView>
        <View style={[s.header, { borderBottomColor: cardBorder }]}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Recherche</Text>
        </View>
      </SafeAreaView>

      {/* Barre de recherche */}
      <View style={s.searchWrap}>
        <View style={[s.searchBar, { backgroundColor: inputBg, borderColor: cardBorder }]}>
          <Ionicons name="search-outline" size={20} color={theme.textSecondary} />
          <TextInput
            style={[s.searchInput, { color: theme.textPrimary }]}
            placeholder="Objets, signes, tutoriels..."
            placeholderTextColor={theme.textSecondary + '80'}
            value={query}
            onChangeText={handleSearch}
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => { setQuery(''); setResults([]); }}>
              <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>

          {/* ── Suggestions ── */}
          {!query && (
            <>
              <Text style={[s.sectionTitle, { color: theme.textPrimary }]}>Suggestions</Text>
              {SUGGESTIONS.map((sug, i) => (
                <TouchableOpacity
                  key={i}
                  activeOpacity={0.8}
                  onPress={() => handleSearch(sug.label)}
                  style={[s.sugCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
                >
                  <View style={[s.sugIco, { backgroundColor: sug.color + '18' }]}>
                    <Ionicons name={sug.icon} size={18} color={sug.color} />
                  </View>
                  <Text style={[s.sugTxt, { color: theme.textPrimary }]}>{sug.label}</Text>
                  <Ionicons name="arrow-forward-outline" size={16} color={theme.textSecondary + '60'} />
                </TouchableOpacity>
              ))}
            </>
          )}

          {/* ── Résultats ── */}
          {query && results.length > 0 && (
            <>
              <Text style={[s.sectionTitle, { color: theme.textPrimary }]}>
                Résultats pour{' '}
                <Text style={{ color: theme.primary }}>"{query}"</Text>
              </Text>
              {results.map(r => {
                const cfg = TYPE_CONFIG[r.type] ?? { icon: 'search-outline', color: theme.primary };
                return (
                  <TouchableOpacity
                    key={r.id}
                    activeOpacity={0.85}
                    onPress={() => router.push(r.route as any)}
                    style={[s.resultCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
                  >
                    <View style={[s.resultIco, { backgroundColor: cfg.color + '18' }]}>
                      <Ionicons name={cfg.icon} size={22} color={cfg.color} />
                    </View>
                    <View style={s.resultBody}>
                      <View style={s.resultTitleRow}>
                        <Text style={[s.resultTitle, { color: theme.textPrimary }]}>{r.title}</Text>
                        <View style={[s.typeBadge, { backgroundColor: cfg.color + '18' }]}>
                          <Text style={[s.typeBadgeTxt, { color: cfg.color }]}>{r.type}</Text>
                        </View>
                      </View>
                      <Text style={[s.resultDesc, { color: theme.textSecondary }]} numberOfLines={2}>
                        {r.desc}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={theme.textSecondary + '60'} />
                  </TouchableOpacity>
                );
              })}
            </>
          )}

          {/* ── Vide ── */}
          {query && results.length === 0 && (
            <View style={s.empty}>
              <View style={[s.emptyIco, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                <Ionicons name="search-outline" size={32} color={theme.textSecondary} />
              </View>
              <Text style={[s.emptyTitle, { color: theme.textPrimary }]}>Aucun résultat</Text>
              <Text style={[s.emptySub, { color: theme.textSecondary }]}>
                Rien trouvé pour "{query}".{'\n'}Essaie une autre recherche.
              </Text>
            </View>
          )}

        </Animated.View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:        { flex: 1 },
  glow:        { position: 'absolute', top: -60, right: -60, width: 200, height: 200, borderRadius: 100 },
  header:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn:     { padding: 4, marginRight: 8 },
  headerTitle: { fontFamily: 'Sora_800ExtraBold', fontSize: 22, letterSpacing: -0.5 },
  searchWrap:  { paddingHorizontal: 16, paddingVertical: 12 },
  searchBar:   { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12 },
  searchInput: { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15 },
  scroll:      { paddingHorizontal: 16, paddingBottom: 100 },
  sectionTitle:{ fontFamily: 'Sora_600SemiBold', fontSize: 16, marginBottom: 12, marginTop: 4 },
  sugCard:     { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 8 },
  sugIco:      { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  sugTxt:      { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 14 },
  resultCard:  { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 10 },
  resultIco:   { width: 46, height: 46, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  resultBody:  { flex: 1 },
  resultTitleRow:{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  resultTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 14, flex: 1 },
  typeBadge:   { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  typeBadgeTxt:{ fontFamily: 'Sora_600SemiBold', fontSize: 11 },
  resultDesc:  { fontFamily: 'Sora_300Light', fontSize: 13, lineHeight: 18 },
  empty:       { alignItems: 'center', paddingTop: 60 },
  emptyIco:    { width: 72, height: 72, borderRadius: 20, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  emptyTitle:  { fontFamily: 'Sora_800ExtraBold', fontSize: 20, marginBottom: 8 },
  emptySub:    { fontFamily: 'Sora_300Light', fontSize: 14, textAlign: 'center', lineHeight: 22 },
});