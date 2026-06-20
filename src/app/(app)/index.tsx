// src/app/(app)/index.tsx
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

const { width } = Dimensions.get('window');
const DRAWER_WIDTH = width * 0.75;

const DRAWER_ITEMS = [
  { icon: 'person-outline'             as const, label: 'Mon profil',      route: '/profile'              },
  { icon: 'moon-outline'               as const, label: 'Apparence',       route: '/settings/appearance'  },
  { icon: 'notifications-outline'      as const, label: 'Notifications',   route: '/notification'         },
  { icon: 'shield-checkmark-outline'   as const, label: 'Confidentialité', route: '/settings/privacy'     },
  { icon: 'language-outline'           as const, label: 'Langue',          route: '/settings/language'    },
  { icon: 'help-circle-outline'        as const, label: 'Aide & Support',  route: '/settings/help'        },
  { icon: 'information-circle-outline' as const, label: 'À propos',        route: '/settings/about'       },
];

export default function HomeScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const [drawerOpen, setDrawerOpen] = useState(false);

  const fade           = useRef(new Animated.Value(0)).current;
  const slideY         = useRef(new Animated.Value(24)).current;
  const drawerX        = useRef(new Animated.Value(-DRAWER_WIDTH)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const detectScale    = useRef(new Animated.Value(1)).current;
  const signScale      = useRef(new Animated.Value(1)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    if (!fontsLoaded) return;

    Animated.parallel([
      Animated.timing(fade,   { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, friction: 10, tension: 65, useNativeDriver: true }),
    ]).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(detectScale, { toValue: 1.025, duration: 2000, useNativeDriver: true }),
        Animated.timing(detectScale, { toValue: 1,     duration: 2000, useNativeDriver: true }),
      ])
    ).start();

    setTimeout(() => {
      Animated.loop(
        Animated.sequence([
          Animated.timing(signScale, { toValue: 1.025, duration: 2000, useNativeDriver: true }),
          Animated.timing(signScale, { toValue: 1,     duration: 2000, useNativeDriver: true }),
        ])
      ).start();
    }, 1000);
  }, [fontsLoaded]);

  const openDrawer = () => {
    setDrawerOpen(true);
    Animated.parallel([
      Animated.spring(drawerX,        { toValue: 0, friction: 10, tension: 60, useNativeDriver: true }),
      Animated.timing(overlayOpacity, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  };

  const closeDrawer = () => {
    Animated.parallel([
      Animated.timing(drawerX,        { toValue: -DRAWER_WIDTH, duration: 250, useNativeDriver: true }),
      Animated.timing(overlayOpacity, { toValue: 0,             duration: 250, useNativeDriver: true }),
    ]).start(() => setDrawerOpen(false));
  };

  if (!fontsLoaded) return null;

  const cardBg     = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const glowColor  = isDark ? 'rgba(99,102,241,0.1)'  : 'rgba(99,102,241,0.06)';

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>

      <View style={[s.glow, { backgroundColor: glowColor }]} />

      {/* ══ DRAWER ══════════════════════════════════════════════════════════ */}
      {drawerOpen && (
        <>
          <Animated.View style={[s.overlay, { opacity: overlayOpacity }]}>
            <TouchableOpacity style={{ flex: 1 }} onPress={closeDrawer} />
          </Animated.View>

          <Animated.View style={[
            s.drawer,
            { backgroundColor: theme.background, borderRightColor: cardBorder },
            { transform: [{ translateX: drawerX }] },
          ]}>
            <SafeAreaView style={{ flex: 1 }}>
              <LinearGradient colors={[theme.primary + '22', 'transparent']} style={s.drawerHead}>
                <LinearGradient colors={[theme.primary, theme.accent]} style={s.drawerAvatar}>
                  <Text style={s.drawerAvatarTxt}>D</Text>
                </LinearGradient>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[s.drawerName,  { color: theme.textPrimary }]}>Divine</Text>
                  <Text style={[s.drawerEmail, { color: theme.textSecondary }]}>divine@miroir.ia</Text>
                </View>
                <TouchableOpacity onPress={closeDrawer}>
                  <Ionicons name="close" size={20} color={theme.textSecondary} />
                </TouchableOpacity>
              </LinearGradient>

              <View style={[s.sep, { backgroundColor: cardBorder }]} />

              <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
                {DRAWER_ITEMS.map((item) => (
                  <TouchableOpacity
                    key={item.label}
                    style={s.drawerItem}
                    activeOpacity={0.75}
                    onPress={() => { closeDrawer(); router.push(item.route as any); }}
                  >
                    <View style={[s.drawerIco, { backgroundColor: theme.primary + '15' }]}>
                      <Ionicons name={item.icon} size={17} color={theme.primary} />
                    </View>
                    <Text style={[s.drawerLbl, { color: theme.textPrimary }]}>{item.label}</Text>
                    <Ionicons name="chevron-forward" size={15} color={theme.textSecondary + '55'} />
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={[s.sep, { backgroundColor: cardBorder }]} />

              <TouchableOpacity
                style={[s.drawerItem, { marginBottom: 24 }]}
                onPress={() => { closeDrawer(); router.push('/profile/logout' as any); }}
              >
                <View style={[s.drawerIco, { backgroundColor: theme.error + '15' }]}>
                  <Ionicons name="log-out-outline" size={17} color={theme.error} />
                </View>
                <Text style={[s.drawerLbl, { color: theme.error }]}>Se déconnecter</Text>
              </TouchableOpacity>
            </SafeAreaView>
          </Animated.View>
        </>
      )}

      {/* ══ HEADER ══════════════════════════════════════════════════════════ */}
      <SafeAreaView>
        <View style={s.header}>
          <TouchableOpacity
            style={[s.hBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
            onPress={openDrawer}
          >
            <Ionicons name="menu-outline" size={22} color={theme.textPrimary} />
          </TouchableOpacity>

          <Text style={[s.hLogo, { color: theme.textPrimary }]}>
            Miroir <Text style={{ color: theme.primary }}>IA</Text>
          </Text>

          <View style={s.hRight}>
            <TouchableOpacity
              onPress={() => router.push('/search' as any)}
              style={[s.hBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
            >
              <Ionicons name="search-outline" size={19} color={theme.textPrimary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => router.push('/notification' as any)}
              style={[s.hBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
            >
              <Ionicons name="notifications-outline" size={19} color={theme.textPrimary} />
              <View style={s.notifDot} />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/profile' as any)}>
              <LinearGradient colors={[theme.primary, theme.accent]} style={s.hAvatar}>
                <Text style={s.hAvatarTxt}>D</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>

      {/* ══ CONTENU ═════════════════════════════════════════════════════════ */}
      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>

          <View style={s.greetBlock}>
            <Text style={[s.greetSub,   { color: theme.textSecondary }]}>Bonjour 👋</Text>
            <Text style={[s.greetTitle, { color: theme.textPrimary }]}>
              Que veux-tu faire{'\n'}aujourd'hui ?
            </Text>
          </View>

          <Animated.View style={{ transform: [{ scale: detectScale }], marginBottom: 16 }}>
            <TouchableOpacity activeOpacity={0.88} onPress={() => router.push('/scan' as any)}>
              <LinearGradient
                colors={['#6366F1', '#4338CA']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={s.featureCard}
              >
                <View style={[s.deco, { width: 140, height: 140, top: -45, right: -45 }]} />
                <View style={[s.deco, { width: 80, height: 80, bottom: -25, left: 60, opacity: 0.1 }]} />
                <View style={s.featureRow}>
                  <View style={s.featureIco}>
                    <Ionicons name="eye-outline" size={32} color="#fff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.featureTitle}>Détection d'objets</Text>
                    <Text style={s.featureDesc}>Identifie instantanément ce qui t'entoure grâce au YOLO</Text>
                  </View>
                  <View style={s.featureArrow}>
                    <Ionicons name="arrow-forward" size={16} color="rgba(255,255,255,0.85)" />
                  </View>
                </View>
                <View style={s.featureBadge}>
                  <Text style={s.featureBadgeTxt}>IA • Temps réel</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View style={{ transform: [{ scale: signScale }], marginBottom: 32 }}>
            <TouchableOpacity activeOpacity={0.88} onPress={() => router.push('/mirror' as any)}>
              <LinearGradient
                colors={['#0EA5E9', '#0369A1']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={s.featureCard}
              >
                <View style={[s.deco, { width: 140, height: 140, top: -45, right: -45 }]} />
                <View style={[s.deco, { width: 80, height: 80, bottom: -25, left: 60, opacity: 0.1 }]} />
                <View style={s.featureRow}>
                  <View style={s.featureIco}>
                    <Ionicons name="hand-left-outline" size={32} color="#fff" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.featureTitle}>Langue des signes</Text>
                    <Text style={s.featureDesc}>Traduis la LSF en temps réel via la caméra et MediaPipe</Text>
                  </View>
                  <View style={s.featureArrow}>
                    <Ionicons name="arrow-forward" size={16} color="rgba(255,255,255,0.85)" />
                  </View>
                </View>
                <View style={s.featureBadge}>
                  <Text style={s.featureBadgeTxt}>LSF • MediaPipe</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <Text style={[s.sectionTitle, { color: theme.textPrimary }]}>Activité récente</Text>
          <View style={s.statsRow}>
            {[
              { label: 'Détections',  value: '128', icon: 'eye-outline'       as const, color: '#6366F1' },
              { label: 'Traductions', value: '47',  icon: 'hand-left-outline' as const, color: '#0EA5E9' },
              { label: 'Sessions',    value: '23',  icon: 'time-outline'      as const, color: '#EC4899' },
            ].map((stat) => (
              <View key={stat.label} style={[s.statCard, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                <View style={[s.statIco, { backgroundColor: stat.color + '18' }]}>
                  <Ionicons name={stat.icon} size={16} color={stat.color} />
                </View>
                <Text style={[s.statVal, { color: theme.textPrimary }]}>{stat.value}</Text>
                <Text style={[s.statLbl, { color: theme.textSecondary }]}>{stat.label}</Text>
              </View>
            ))}
          </View>

          <Text style={[s.sectionTitle, { color: theme.textPrimary, marginTop: 8 }]}>Communauté</Text>
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => router.push('/chat' as any)}
            style={[s.chatCard, { backgroundColor: cardBg, borderColor: cardBorder }]}
          >
            <LinearGradient colors={['#EC4899', '#BE185D']} style={s.chatIco}>
              <Ionicons name="chatbubbles" size={20} color="#fff" />
            </LinearGradient>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={[s.chatCardTitle, { color: theme.textPrimary }]}>Communauté Miroir IA</Text>
              <Text style={[s.chatCardSub,   { color: theme.textSecondary }]}>24 membres en ligne · 3 nouveaux messages</Text>
            </View>
            <View style={s.chatRight}>
              <View style={s.chatBadge}>
                <Text style={s.chatBadgeTxt}>3</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.textSecondary} />
            </View>
          </TouchableOpacity>

        </Animated.View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1 },
  glow: { position: 'absolute', top: -100, alignSelf: 'center', width: 320, height: 320, borderRadius: 160 },

  overlay:        { position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.55)', zIndex: 100 } as any,
  drawer:         { position: 'absolute', top: 0, left: 0, bottom: 0, width: DRAWER_WIDTH, zIndex: 101, borderRightWidth: 1 },
  drawerHead:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 56, paddingBottom: 20 },
  drawerAvatar:   { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  drawerAvatarTxt:{ fontFamily: 'Sora_800ExtraBold', fontSize: 20, color: '#fff' },
  drawerName:     { fontFamily: 'Sora_600SemiBold', fontSize: 16 },
  drawerEmail:    { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 2 },
  sep:            { height: 1, marginHorizontal: 20, marginVertical: 6 },
  drawerItem:     { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 13 },
  drawerIco:      { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  drawerLbl:      { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15 },

  header:   { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  hBtn:     { width: 38, height: 38, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center', position: 'relative' },
  hLogo:    { flex: 1, fontFamily: 'Sora_800ExtraBold', fontSize: 20, letterSpacing: -0.5, textAlign: 'center' },
  hRight:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  notifDot: { position: 'absolute', top: 7, right: 7, width: 7, height: 7, borderRadius: 4, backgroundColor: '#EF4444' },
  hAvatar:  { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  hAvatarTxt:{ fontFamily: 'Sora_800ExtraBold', fontSize: 15, color: '#fff' },

  scroll: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 120 },

  greetBlock: { marginBottom: 24 },
  greetSub:   { fontFamily: 'Sora_300Light', fontSize: 14, marginBottom: 4 },
  greetTitle: { fontFamily: 'Sora_800ExtraBold', fontSize: 26, letterSpacing: -0.6, lineHeight: 34 },

  featureCard:    { borderRadius: 22, overflow: 'hidden', padding: 20, paddingBottom: 40 },
  deco:           { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.13)' },
  featureRow:     { flexDirection: 'row', alignItems: 'center', gap: 14 },
  featureIco:     { width: 58, height: 58, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  featureTitle:   { fontFamily: 'Sora_600SemiBold', fontSize: 17, color: '#fff', marginBottom: 5 },
  featureDesc:    { fontFamily: 'Sora_300Light', fontSize: 12, color: 'rgba(255,255,255,0.75)', lineHeight: 17 },
  featureArrow:   { width: 32, height: 32, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  featureBadge:   { position: 'absolute', bottom: 12, left: 20, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  featureBadgeTxt:{ fontFamily: 'Sora_300Light', fontSize: 11, color: '#fff', letterSpacing: 0.3 },

  sectionTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 16, marginBottom: 14 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 28 },
  statCard: { flex: 1, alignItems: 'center', gap: 6, padding: 14, borderRadius: 16, borderWidth: 1 },
  statIco:  { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statVal:  { fontFamily: 'Sora_800ExtraBold', fontSize: 20 },
  statLbl:  { fontFamily: 'Sora_300Light', fontSize: 11 },

  chatCard:     { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 18, padding: 16 },
  chatIco:      { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  chatCardTitle:{ fontFamily: 'Sora_600SemiBold', fontSize: 14, marginBottom: 3 },
  chatCardSub:  { fontFamily: 'Sora_300Light', fontSize: 12, lineHeight: 16 },
  chatRight:    { flexDirection: 'row', alignItems: 'center', gap: 6 },
  chatBadge:    { backgroundColor: '#EC4899', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  chatBadgeTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 11, color: '#fff' },
});