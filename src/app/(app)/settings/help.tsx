// app/(app)/settings/help.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, Animated, SafeAreaView, Linking,
} from 'react-native';
import { useRouter, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';

const FAQ = [
  { q: 'Comment utiliser le mode miroir ?',          a: 'Ouvre l\'onglet LSF, pointe la caméra frontale vers toi et fais des signes. L\'IA te corrige en temps réel.',                           icon: 'hand-left-outline'  as const },
  { q: 'Pourquoi l\'app demande-t-elle la caméra ?', a: 'La caméra est essentielle pour détecter les objets et reconnaître la langue des signes. Sans elle, l\'app ne peut pas fonctionner.',   icon: 'camera-outline'     as const },
  { q: 'L\'app fonctionne-t-elle hors ligne ?',      a: 'Oui ! La détection et la LSF fonctionnent hors ligne après le premier chargement des modèles IA.',                                     icon: 'wifi-outline'       as const },
  { q: 'Comment améliorer la précision ?',           a: 'Assure-toi d\'avoir un bon éclairage et de pointer directement vers les objets ou tes mains. Plus tu utilises l\'app, plus elle s\'améliore.', icon: 'bulb-outline' as const },
  { q: 'Mes données sont-elles sécurisées ?',        a: 'Oui. Toutes tes données sont chiffrées. Aucune image ou vidéo n\'est stockée sans ton consentement explicite.',                         icon: 'shield-outline'     as const },
];

const CONTACT_OPTIONS = [
  { icon: 'mail-outline'     as const, label: 'Email',        value: 'support@miroir.ia',              color: '#6366F1', action: () => Linking.openURL('mailto:support@miroir.ia') },
  { icon: 'chatbubble-outline' as const, label: 'Chat IA',    value: 'Assistant intégré',              color: '#0EA5E9', action: () => {router.push('/(app)/chat');} },
  { icon: 'logo-whatsapp'    as const, label: 'WhatsApp',     value: '+237 6 99 71 23 14',             color: '#25D366', action: () => Linking.openURL('https://wa.me/237699712314') },
];

export default function HelpScreen() {
  const router = useRouter();
  const { theme, isDark } = useTheme();

  const [openFaq, setOpenFaq] = useState<number | null>(null);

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

  const cardBg     = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const glowColor  = isDark ? 'rgba(99,102,241,0.08)'  : 'rgba(99,102,241,0.05)';
  const cornerColor= isDark ? 'rgba(99,102,241,0.4)'   : theme.primary + '55';
  const faqOpenBg  = isDark ? 'rgba(99,102,241,0.08)'  : '#F5F3FF';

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
          <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Aide & Support</Text>
          <View style={{ width: 32 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>

          {/* Bandeau aide rapide */}
          <LinearGradient
            colors={isDark ? ['rgba(99,102,241,0.2)', 'transparent'] : ['#EEF2FF', '#F8FAFF']}
            style={[s.banner, { borderColor: theme.primary + '30' }]}
          >
            <Text style={[s.bannerTitle, { color: theme.textPrimary }]}>Comment pouvons-nous t'aider ? 🤝</Text>
            <Text style={[s.bannerDesc, { color: theme.textSecondary }]}>
              Consulte la FAQ ou contacte notre équipe directement.
            </Text>
          </LinearGradient>

          {/* FAQ accordion */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary }]}>Questions fréquentes</Text>
          <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {FAQ.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <View
                  key={index}
                  style={[
                    s.faqItem,
                    index < FAQ.length - 1 && { borderBottomWidth: 1, borderBottomColor: cardBorder },
                    isOpen && { backgroundColor: faqOpenBg },
                  ]}
                >
                  <TouchableOpacity
                    style={s.faqQ}
                    onPress={() => setOpenFaq(isOpen ? null : index)}
                    activeOpacity={0.75}
                  >
                    <View style={[s.faqIco, { backgroundColor: theme.primary + '15' }]}>
                      <Ionicons name={item.icon} size={16} color={theme.primary} />
                    </View>
                    <Text style={[s.faqQTxt, { color: theme.textPrimary, flex: 1 }]}>
                      {item.q}
                    </Text>
                    <Ionicons
                      name={isOpen ? 'chevron-up' : 'chevron-down'}
                      size={16}
                      color={theme.textSecondary}
                    />
                  </TouchableOpacity>
                  {isOpen && (
                    <Text style={[s.faqA, { color: theme.textSecondary }]}>{item.a}</Text>
                  )}
                </View>
              );
            })}
          </View>

          {/* Contact */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary, marginTop: 8 }]}>Nous contacter</Text>
          <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {CONTACT_OPTIONS.map((opt, i) => (
              <TouchableOpacity
                key={opt.label}
                style={[s.contactRow, i < CONTACT_OPTIONS.length - 1 && { borderBottomWidth: 1, borderBottomColor: cardBorder }]}
                onPress={opt.action}
                activeOpacity={0.75}
              >
                <View style={[s.contactIco, { backgroundColor: opt.color + '15' }]}>
                  <Ionicons name={opt.icon} size={18} color={opt.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[s.contactLabel, { color: theme.textPrimary }]}>{opt.label}</Text>
                  <Text style={[s.contactValue, { color: theme.textSecondary }]}>{opt.value}</Text>
                </View>
                <Ionicons name="arrow-forward-outline" size={16} color={opt.color} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Version */}
          <View style={s.versionRow}>
            <Text style={[s.versionTxt, { color: theme.textSecondary + '80' }]}>
              Miroir IA • Version 1.0.0
            </Text>
          </View>

        </Animated.View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1 },
  glow:   { position: 'absolute', top: -80, right: -60, width: 200, height: 200, borderRadius: 100 },
  corner: { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL:    { top: 48, left: 24,  borderTopWidth: 1, borderLeftWidth: 1  },
  cTR:    { top: 48, right: 24, borderTopWidth: 1, borderRightWidth: 1 },
  header:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn:     { padding: 4 },
  headerTitle: { flex: 1, fontFamily: 'Sora_800ExtraBold', fontSize: 20, letterSpacing: -0.5, textAlign: 'center' },
  scroll:      { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100 },
  banner:      { borderWidth: 1, borderRadius: 16, padding: 18, marginBottom: 28 },
  bannerTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 15, marginBottom: 4 },
  bannerDesc:  { fontFamily: 'Sora_300Light', fontSize: 13, lineHeight: 18 },
  sectionLabel:{ fontFamily: 'Sora_400Regular', fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 10 },
  card:        { borderWidth: 1, borderRadius: 18, overflow: 'hidden', marginBottom: 12 },
  faqItem:     { padding: 14 },
  faqQ:        { flexDirection: 'row', alignItems: 'center', gap: 10 },
  faqIco:      { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  faqQTxt:     { fontFamily: 'Sora_600SemiBold', fontSize: 13 },
  faqA:        { fontFamily: 'Sora_300Light', fontSize: 13, lineHeight: 19, marginTop: 10, paddingLeft: 40 },
  contactRow:  { flexDirection: 'row', alignItems: 'center', padding: 14 },
  contactIco:  { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  contactLabel:{ fontFamily: 'Sora_600SemiBold', fontSize: 14 },
  contactValue:{ fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 1 },
  versionRow:  { alignItems: 'center', marginTop: 20 },
  versionTxt:  { fontFamily: 'Sora_300Light', fontSize: 12 },
});