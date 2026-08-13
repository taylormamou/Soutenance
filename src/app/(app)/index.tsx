// app/(app)/index.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated,
  ScrollView, Dimensions, SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useAuth } from 'src/features/auth/authprovider';
import { statsService, UserStats } from 'src/features/stats/statsService';

const { width } = Dimensions.get('window');
const DRAWER_WIDTH = width * 0.75;

const DRAWER_ITEMS = [
  { icon: 'person-outline' as const, label: 'Mon profil', route: '/profile' },
  { icon: 'moon-outline' as const, label: 'Apparence', route: '/settings/appearance' },
  { icon: 'notifications-outline' as const, label: 'Notifications', route: '/notification' },
  { icon: 'shield-checkmark-outline' as const, label: 'Confidentialité', route: '/settings/privacy' },
  { icon: 'language-outline' as const, label: 'Langue', route: '/settings/language' },
  { icon: 'help-circle-outline' as const, label: 'Aide & Support', route: '/settings/help' },
  { icon: 'information-circle-outline' as const, label: 'À propos', route: '/settings/about' },
];

export default function HomeScreen() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const { theme, isDark } = useTheme();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [stats, setStats] = useState<UserStats>({
    detections: 0,
    translations: 0,
    xp: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  const fade = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(24)).current;
  const drawerX = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  // Animations d'entrée
  useEffect(() => {
    if (!fontsLoaded || isLoading) return;

    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, friction: 10, tension: 65, useNativeDriver: true }),
    ]).start();
  }, [fontsLoaded, isLoading]);

  // Charger les stats réelles de l'utilisateur
  useEffect(() => {
    if (!user?.id) {
      setStatsLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const data = await statsService.getUserStats(user.id);
        if (!cancelled) setStats(data);
      } catch (e) {
        console.error('Erreur chargement stats', e);
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const openDrawer = () => {
    setDrawerOpen(true);
    Animated.parallel([
      Animated.spring(drawerX, { toValue: 0, friction: 10, tension: 60, useNativeDriver: true }),
      Animated.timing(overlayOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  };

  const closeDrawer = () => {
    Animated.parallel([
      Animated.timing(drawerX, { toValue: -DRAWER_WIDTH, duration: 250, useNativeDriver: true }),
      Animated.timing(overlayOpacity, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => setDrawerOpen(false));
  };

  if (!fontsLoaded || isLoading) {
    return <View style={{ flex: 1, backgroundColor: theme.background }} />;
  }

  const userInitial = user?.prenom ? user.prenom[0].toUpperCase() : 'U';
  const fullName = user
    ? `${user.prenom || ''} ${user.nom || ''}`.trim() || 'Utilisateur'
    : 'Utilisateur';

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <View
        style={[
          s.glow,
          {
            backgroundColor: isDark
              ? 'rgba(99,102,241,0.1)'
              : 'rgba(99,102,241,0.06)',
          },
        ]}
      />

      {/* DRAWER */}
      {drawerOpen && (
        <>
          <Animated.View style={[s.overlay, { opacity: overlayOpacity }]}>
            <TouchableOpacity style={{ flex: 1 }} onPress={closeDrawer} />
          </Animated.View>

          <Animated.View
            style={[
              s.drawer,
              {
                backgroundColor: theme.background,
                transform: [{ translateX: drawerX }],
              },
            ]}
          >
            <SafeAreaView style={{ flex: 1 }}>
              <LinearGradient
                colors={[theme.primary + '22', 'transparent']}
                style={s.drawerHead}
              >
                <LinearGradient
                  colors={[theme.primary, theme.accent]}
                  style={s.drawerAvatar}
                >
                  <Text style={s.drawerAvatarTxt}>{userInitial}</Text>
                </LinearGradient>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[s.drawerName, { color: theme.textPrimary }]}>
                    {fullName}
                  </Text>
                  <Text style={[s.drawerEmail, { color: theme.textSecondary }]}>
                    {user?.email || 'utilisateur@miroir.ia'}
                  </Text>
                </View>
                <TouchableOpacity onPress={closeDrawer}>
                  <Ionicons name="close" size={20} color={theme.textSecondary} />
                </TouchableOpacity>
              </LinearGradient>

              <ScrollView showsVerticalScrollIndicator={false}>
                {DRAWER_ITEMS.map((item) => (
                  <TouchableOpacity
                    key={item.label}
                    style={s.drawerItem}
                    onPress={() => {
                      closeDrawer();
                      router.push(item.route as any);
                    }}
                  >
                    <View
                      style={[
                        s.drawerIco,
                        { backgroundColor: theme.primary + '15' },
                      ]}
                    >
                      <Ionicons
                        name={item.icon}
                        size={17}
                        color={theme.primary}
                      />
                    </View>
                    <Text style={[s.drawerLbl, { color: theme.textPrimary }]}>
                      {item.label}
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={15}
                      color={theme.textSecondary + '55'}
                    />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </SafeAreaView>
          </Animated.View>
        </>
      )}

      {/* HEADER */}
      <SafeAreaView>
        <View style={s.header}>
          <TouchableOpacity style={s.hBtn} onPress={openDrawer}>
            <Ionicons name="menu-outline" size={40} color={theme.textPrimary} />
          </TouchableOpacity>

          <Text style={[s.hLogo, { color: theme.textPrimary }]}>
            Miroir <Text style={{ color: theme.primary }}>IA</Text>
          </Text>

          <View style={s.hRight}>
            <TouchableOpacity onPress={() => router.push('/search')}>
              <Ionicons
                name="search-outline"
                size={22}
                color={theme.textPrimary}
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/notification')}>
              <Ionicons
                name="notifications-outline"
                size={22}
                color={theme.textPrimary}
              />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => router.push('/profile')}>
              <LinearGradient
                colors={[theme.primary, theme.accent]}
                style={s.hAvatar}
              >
                <Text style={s.hAvatarTxt}>{userInitial}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      {/* CONTENU PRINCIPAL */}
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{ opacity: fade, transform: [{ translateY: slideY }] }}
        >
          <View style={s.greetBlock}>
            <Text style={[s.greetSub, { color: theme.textSecondary }]}>
              Bonjour 👋
            </Text>
            <Text style={[s.greetTitle, { color: theme.textPrimary }]}>
              Que veux-tu faire aujourd'hui, {user?.prenom || 'Utilisateur'} ?
            </Text>
          </View>

          {/* Cartes de fonctionnalités */}
          <TouchableOpacity onPress={() => router.push('/scan')}>
            <LinearGradient
              colors={['#6366F1', '#4338CA']}
              style={s.featureCard}
            >
              <View style={s.featureRow}>
                <View style={s.featureIco}>
                  <Ionicons name="eye-outline" size={32} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.featureTitle}>Détection d'objets</Text>
                  <Text style={s.featureDesc}>
                    Identifie instantanément ce qui t'entoure
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/mirror')}>
            <LinearGradient
              colors={['#0EA5E9', '#0369A1']}
              style={s.featureCard}
            >
              <View style={s.featureRow}>
                <View style={s.featureIco}>
                  <Ionicons name="hand-left-outline" size={32} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.featureTitle}>Langue des Signes</Text>
                  <Text style={s.featureDesc}>
                    Traduis la LSF en temps réel
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.push('/chat')}>
            <LinearGradient
              colors={['#EC4899', '#DB2777']}
              style={s.featureCard}
            >
              <View style={s.featureRow}>
                <View style={s.featureIco}>
                  <Ionicons name="chatbubbles-outline" size={32} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.featureTitle}>Chat IA</Text>
                  <Text style={s.featureDesc}>
                    Échanger instantanément avec l'Assistant Miroir IA
                  </Text>
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>

        {/* Activité récente */}
            <Text style={[s.sectionTitle, { color: theme.textPrimary }]}>
              Activité récente
            </Text>
            <View style={s.statsRow}>
              <View style={[s.statCard, { backgroundColor: theme.surface }]}>
                <Text style={[s.statVal, { color: theme.textPrimary }]}>
                  {statsLoading ? '—' : stats.detections}
                </Text>
                <Text style={[s.statLbl, { color: theme.primary }]}>
                  Détections
                </Text>
              </View>

              <View style={[s.statCard, { backgroundColor: theme.surface }]}>
                <Text style={[s.statVal, { color: theme.textPrimary }]}>
                  {statsLoading ? '—' : stats.translations}
                </Text>
                <Text style={[s.statLbl, { color: theme.primary }]}>
                  Traductions
                </Text>
              </View>

              <View style={[s.statCard, { backgroundColor: theme.surface }]}>
                <Text style={[s.statVal, { color: theme.textPrimary }]}>
                  {statsLoading ? '—' : stats.xp}
                </Text>
                <Text style={[s.statLbl, { color: theme.primary }]}>
                  XP
                </Text>
              </View>
            </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

/* ==================== STYLES ==================== */
const s = StyleSheet.create({
  root: { flex: 1 },
  glow: {
    position: 'absolute',
    top: -100,
    alignSelf: 'center',
    width: 320,
    height: 320,
    borderRadius: 160,
  },
  overlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    zIndex: 100,
  },
  drawer: {
    position: 'absolute',
    top: 0,
    left: 0,
    bottom: 0,
    width: DRAWER_WIDTH,
    zIndex: 101,
    borderRightWidth: 1,
  },
  drawerHead: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 20,
  },
  drawerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerAvatarTxt: {
    fontFamily: 'Sora_800ExtraBold',
    fontSize: 20,
    color: '#fff',
  },
  drawerName: { fontFamily: 'Sora_600SemiBold', fontSize: 16 },
  drawerEmail: { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 2 },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 13,
  },
  drawerIco: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerLbl: { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  hBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hLogo: {
    flex: 1,
    fontFamily: 'Sora_800ExtraBold',
    fontSize: 20,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  hRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hAvatar: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hAvatarTxt: {
    fontFamily: 'Sora_800ExtraBold',
    fontSize: 15,
    color: '#fff',
  },
  scroll: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 100 },
  greetBlock: { marginBottom: 24 },
  greetSub: {
    fontFamily: 'Sora_300Light',
    fontSize: 14,
    marginBottom: 4,
  },
  greetTitle: {
    fontFamily: 'Sora_800ExtraBold',
    fontSize: 26,
    letterSpacing: -0.6,
    lineHeight: 34,
  },
  featureCard: { borderRadius: 22, padding: 20, marginBottom: 16 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featureIco: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 17,
    color: '#fff',
  },
  featureDesc: {
    fontFamily: 'Sora_300Light',
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  sectionTitle: {
    fontFamily: 'Sora_600SemiBold',
    fontSize: 16,
    marginBottom: 14,
    marginTop: 8,
  },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  statVal: { fontFamily: 'Sora_800ExtraBold', fontSize: 22 },
  statLbl: { fontFamily: 'Sora_300Light', fontSize: 12 },
});