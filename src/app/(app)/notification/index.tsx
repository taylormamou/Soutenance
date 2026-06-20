// app/(app)/notifications/index.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Animated, SafeAreaView, Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';

// ── Types ─────────────────────────────────────────────────────────────────────
type Notif = {
  id:    string;
  type:  'detection' | 'update' | 'tip' | 'community' | 'ai';
  title: string;
  desc:  string;
  time:  string;
  read:  boolean;
};

// ── Config icône / couleur par type ──────────────────────────────────────────
const TYPE_CONFIG = {
  detection: { icon: 'eye-outline'          as const, color: '#6366F1' },
  update:    { icon: 'arrow-up-circle-outline' as const, color: '#10B981' },
  tip:       { icon: 'bulb-outline'         as const, color: '#F59E0B' },
  community: { icon: 'people-outline'       as const, color: '#EC4899' },
  ai:        { icon: 'sparkles-outline'     as const, color: '#0EA5E9' },
};

// ── Données mock ──────────────────────────────────────────────────────────────
const NOTIFS: Notif[] = [
  { id: '1', type: 'detection', title: 'Détection réussie',          desc: 'Ton dernier scan a identifié 3 objets avec 94% de précision.',        time: 'Il y a 12 min', read: false },
  { id: '2', type: 'ai',        title: 'L\'IA a une réponse pour toi', desc: 'Ton assistant a analysé ta session LSF et a des suggestions.',         time: 'Il y a 1h',     read: false },
  { id: '3', type: 'community', title: 'Nouveau message',             desc: 'Kwame a répondu dans la Communauté Miroir IA.',                        time: 'Il y a 2h',     read: false },
  { id: '4', type: 'update',    title: 'Mise à jour disponible',      desc: 'Version 1.2.0 : amélioration de la reconnaissance LSF et du YOLO.',    time: 'Hier à 14:30',  read: true  },
  { id: '5', type: 'tip',       title: 'Astuce du jour',              desc: 'Essaie le mode miroir pour pratiquer la LSF en privé — sans caméra.', time: 'Il y a 2 jours', read: true },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  // ── État ─────────────────────────────────────────────────────────────────────
  const [notifs,     setNotifs]     = useState<Notif[]>(NOTIFS);
  const [activeFilter, setFilter]   = useState<'all' | 'unread'>('all');

  // ── Animations ───────────────────────────────────────────────────────────────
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

  // ── Helpers ───────────────────────────────────────────────────────────────────
  const markAllRead = () => setNotifs(prev => prev.map(n => ({ ...n, read: true })));
  const markRead    = (id: string) => setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  const unreadCount = notifs.filter(n => !n.read).length;
  const displayed   = activeFilter === 'unread' ? notifs.filter(n => !n.read) : notifs;

  // ── Couleurs dynamiques ───────────────────────────────────────────────────────
  const cardBg      = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder  = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const glowColor   = isDark ? 'rgba(99,102,241,0.08)'  : 'rgba(99,102,241,0.05)';
  const cornerColor = isDark ? 'rgba(99,102,241,0.4)'   : theme.primary + '55';
  const filterBg    = isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9';

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      {/* Lueur décorative */}
      <View style={[s.glow, { backgroundColor: glowColor }]} />

      {/* Coins HUD */}
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />

      {/* ── Header ── */}
      <SafeAreaView>
        <View style={[s.header, { borderBottomColor: cardBorder }]}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Notifications</Text>
            {unreadCount > 0 && (
              <Text style={[s.headerSub, { color: theme.textSecondary }]}>
                {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
              </Text>
            )}
          </View>

          {/* Tout marquer lu */}
          {unreadCount > 0 && (
            <TouchableOpacity
              onPress={markAllRead}
              style={[s.markAllBtn, { backgroundColor: theme.primary + '15', borderColor: theme.primary + '30' }]}
            >
              <Text style={[s.markAllTxt, { color: theme.primary }]}>Tout lire</Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>

      {/* ── Filtres ── */}
      <View style={[s.filterRow, { backgroundColor: filterBg, borderColor: cardBorder }]}>
        {(['all', 'unread'] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[s.filterBtn, activeFilter === f && { backgroundColor: theme.primary }]}
            onPress={() => setFilter(f)}
          >
            <Text style={[
              s.filterTxt,
              { color: activeFilter === f ? '#fff' : theme.textSecondary },
            ]}>
              {f === 'all' ? 'Toutes' : `Non lues (${unreadCount})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Liste ── */}
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>

          {displayed.length === 0 ? (
            /* ── État vide ── */
            <View style={s.empty}>
              <View style={[s.emptyIco, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                <Ionicons name="notifications-off-outline" size={36} color={theme.textSecondary} />
              </View>
              <Text style={[s.emptyTitle, { color: theme.textPrimary }]}>Tout est à jour ✓</Text>
              <Text style={[s.emptyDesc,  { color: theme.textSecondary }]}>
                Aucune notification non lue pour l'instant.
              </Text>
            </View>
          ) : (
            displayed.map((notif, index) => {
              const config = TYPE_CONFIG[notif.type];
              return (
                <TouchableOpacity
                  key={notif.id}
                  activeOpacity={0.85}
                  onPress={() => markRead(notif.id)}
                  style={[
                    s.card,
                    { backgroundColor: cardBg, borderColor: cardBorder },
                    // Bordure gauche colorée si non lu
                    !notif.read && { borderLeftWidth: 3, borderLeftColor: config.color },
                  ]}
                >
                  {/* Icône type */}
                  <View style={[s.cardIco, { backgroundColor: config.color + '18' }]}>
                    <Ionicons name={config.icon} size={20} color={config.color} />
                  </View>

                  {/* Contenu */}
                  <View style={s.cardBody}>
                    <View style={s.cardTitleRow}>
                      <Text style={[s.cardTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                        {notif.title}
                      </Text>
                      {/* Point non lu */}
                      {!notif.read && (
                        <View style={[s.unreadDot, { backgroundColor: config.color }]} />
                      )}
                    </View>
                    <Text style={[s.cardDesc, { color: theme.textSecondary }]} numberOfLines={2}>
                      {notif.desc}
                    </Text>
                    <View style={s.cardFooter}>
                      <Ionicons name="time-outline" size={11} color={theme.textSecondary + '80'} />
                      <Text style={[s.cardTime, { color: theme.textSecondary + '80' }]}>
                        {notif.time}
                      </Text>
                      {/* Badge type */}
                      <View style={[s.typeBadge, { backgroundColor: config.color + '15' }]}>
                        <Text style={[s.typeBadgeTxt, { color: config.color }]}>
                          {notif.type === 'detection' ? 'Détection'
                            : notif.type === 'update'    ? 'Mise à jour'
                            : notif.type === 'tip'       ? 'Astuce'
                            : notif.type === 'community' ? 'Communauté'
                            : 'IA'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {/* Flèche */}
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={theme.textSecondary + '60'}
                    style={{ alignSelf: 'center' }}
                  />
                </TouchableOpacity>
              );
            })
          )}

        </Animated.View>
      </ScrollView>

    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1 },
  glow: { position: 'absolute', top: -80, right: -60, width: 220, height: 220, borderRadius: 110 },

  // Coins HUD
  corner: { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL:    { top: 48, left: 24,  borderTopWidth: 1, borderLeftWidth: 1  },
  cTR:    { top: 48, right: 24, borderTopWidth: 1, borderRightWidth: 1 },

  // Header
  header:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn:     { padding: 4, marginRight: 8 },
  headerTitle: { fontFamily: 'Sora_800ExtraBold', fontSize: 22, letterSpacing: -0.5 },
  headerSub:   { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 1 },
  markAllBtn:  { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 6 },
  markAllTxt:  { fontFamily: 'Sora_600SemiBold', fontSize: 12 },

  // Filtres
  filterRow: { flexDirection: 'row', margin: 16, borderRadius: 14, borderWidth: 1, padding: 4, gap: 4 },
  filterBtn: { flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: 'center' },
  filterTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 13 },

  scroll: { paddingHorizontal: 16, paddingBottom: 100 },

  // Carte notification
  card: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    borderWidth: 1, borderRadius: 16,
    padding: 14, marginBottom: 10,
  },
  cardIco:      { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  cardBody:     { flex: 1 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  cardTitle:    { fontFamily: 'Sora_600SemiBold', fontSize: 14, flex: 1 },
  unreadDot:    { width: 7, height: 7, borderRadius: 4 },
  cardDesc:     { fontFamily: 'Sora_300Light', fontSize: 13, lineHeight: 18, marginBottom: 8 },
  cardFooter:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardTime:     { fontFamily: 'Sora_300Light', fontSize: 11, flex: 1 },
  typeBadge:    { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 },
  typeBadgeTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 10 },

  // État vide
  empty:      { alignItems: 'center', paddingTop: 80 },
  emptyIco:   { width: 80, height: 80, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  emptyTitle: { fontFamily: 'Sora_800ExtraBold', fontSize: 22, marginBottom: 8 },
  emptyDesc:  { fontFamily: 'Sora_300Light', fontSize: 14, textAlign: 'center' },
});