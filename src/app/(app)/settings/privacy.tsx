// app/(app)/settings/privacy.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Switch, ScrollView,
  TouchableOpacity, Alert, Animated, SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';

const PERMISSIONS = [
  { id: 'camera',  icon: 'camera-outline'  as const, name: 'Caméra',   desc: 'Nécessaire pour détection et traduction LSF', enabled: true,  color: '#6366F1' },
  { id: 'micro',   icon: 'mic-outline'     as const, name: 'Micro',    desc: 'Pour enregistrement vocal optionnel',          enabled: false, color: '#0EA5E9' },
  { id: 'storage', icon: 'folder-outline'  as const, name: 'Stockage', desc: 'Sauvegarde locale des modèles IA',             enabled: true,  color: '#10B981' },
];

const DATA_ACTIONS = [
  { id: 'export', icon: 'download-outline'       as const, label: 'Exporter mes données (JSON)', color: '#6366F1', danger: false },
  { id: 'delete', icon: 'trash-outline'           as const, label: 'Supprimer toutes mes données', color: '#EF4444', danger: true  },
];

export default function PrivacySettings() {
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

      {/* Header */}
      <SafeAreaView>
        <View style={[s.header, { borderBottomColor: cardBorder }]}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Confidentialité</Text>
          <View style={{ width: 32 }} />
        </View>
      </SafeAreaView>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>

          {/* Bandeau sécurité */}
          <LinearGradient
            colors={isDark ? ['rgba(99,102,241,0.2)', 'rgba(99,102,241,0.05)'] : ['#EEF2FF', '#F8FAFF']}
            style={[s.secBanner, { borderColor: theme.primary + '30' }]}
          >
            <View style={[s.secIco, { backgroundColor: theme.primary + '20' }]}>
              <Ionicons name="shield-checkmark" size={22} color={theme.primary} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={[s.secTitle, { color: theme.textPrimary }]}>Données protégées</Text>
              <Text style={[s.secDesc,  { color: theme.textSecondary }]}>
                Chiffrées · Aucune vente à des tiers · RGPD conforme
              </Text>
            </View>
          </LinearGradient>

          {/* Permissions */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary }]}>Permissions système</Text>
          <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {PERMISSIONS.map((p, i) => (
              <View
                key={p.id}
                style={[s.permRow, i < PERMISSIONS.length - 1 && { borderBottomWidth: 1, borderBottomColor: cardBorder }]}
              >
                <View style={[s.permIco, { backgroundColor: p.color + '18' }]}>
                  <Ionicons name={p.icon} size={18} color={p.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={[s.permName, { color: theme.textPrimary }]}>{p.name}</Text>
                  <Text style={[s.permDesc, { color: theme.textSecondary }]}>{p.desc}</Text>
                </View>
                <Switch
                  value={p.enabled}
                  disabled
                  onValueChange={() =>
                    Alert.alert('Paramètres système', 'Modifie cette permission dans les réglages de ton téléphone.')
                  }
                  trackColor={{ false: cardBorder, true: p.color + '80' }}
                  thumbColor={p.enabled ? p.color : '#9CA3AF'}
                />
              </View>
            ))}
          </View>

          {/* Info système */}
          <TouchableOpacity
            style={[s.sysBtn, { backgroundColor: cardBg, borderColor: cardBorder }]}
            onPress={() => Alert.alert('Paramètres', 'Ouvre les réglages de ton appareil pour modifier les permissions.')}
          >
            <Ionicons name="phone-portrait-outline" size={18} color={theme.primary} />
            <Text style={[s.sysBtnTxt, { color: theme.primary }]}>
              Gérer dans les paramètres système →
            </Text>
          </TouchableOpacity>

          {/* Données */}
          <Text style={[s.sectionLabel, { color: theme.textSecondary, marginTop: 8 }]}>Mes données</Text>
          <View style={[s.card, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            {DATA_ACTIONS.map((a, i) => (
              <TouchableOpacity
                key={a.id}
                style={[s.dataRow, i < DATA_ACTIONS.length - 1 && { borderBottomWidth: 1, borderBottomColor: cardBorder }]}
                onPress={() => {
                  if (a.danger) {
                    Alert.alert(
                      'Supprimer mes données',
                      'Cette action est irréversible. Toutes tes données seront effacées.',
                      [
                        { text: 'Annuler', style: 'cancel' },
                        { text: 'Supprimer', style: 'destructive', onPress: () => {} },
                      ]
                    );
                  } else {
                    Alert.alert('Export', 'Ton fichier JSON sera prêt dans quelques instants.');
                  }
                }}
              >
                <View style={[s.dataIco, { backgroundColor: a.color + '15' }]}>
                  <Ionicons name={a.icon} size={18} color={a.color} />
                </View>
                <Text style={[s.dataLabel, { color: a.color, flex: 1, marginLeft: 12 }]}>
                  {a.label}
                </Text>
                <Ionicons name="chevron-forward" size={16} color={a.color + '80'} />
              </TouchableOpacity>
            ))}
          </View>

          {/* Note légale */}
          <View style={[s.legalNote, { backgroundColor: cardBg, borderColor: cardBorder }]}>
            <Ionicons name="information-circle-outline" size={16} color={theme.textSecondary} />
            <Text style={[s.legalTxt, { color: theme.textSecondary }]}>
              Tes données sont stockées sur des serveurs sécurisés. Conformément au RGPD, tu peux demander leur suppression à tout moment.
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
  secBanner:   { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 28 },
  secIco:      { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  secTitle:    { fontFamily: 'Sora_600SemiBold', fontSize: 14, marginBottom: 2 },
  secDesc:     { fontFamily: 'Sora_300Light', fontSize: 12, lineHeight: 17 },
  sectionLabel:{ fontFamily: 'Sora_400Regular', fontSize: 12, letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 10 },
  card:        { borderWidth: 1, borderRadius: 18, overflow: 'hidden', marginBottom: 12 },
  permRow:     { flexDirection: 'row', alignItems: 'center', padding: 14 },
  permIco:     { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  permName:    { fontFamily: 'Sora_600SemiBold', fontSize: 14 },
  permDesc:    { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 1 },
  sysBtn:      { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 24 },
  sysBtnTxt:   { fontFamily: 'Sora_600SemiBold', fontSize: 13 },
  dataRow:     { flexDirection: 'row', alignItems: 'center', padding: 14 },
  dataIco:     { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  dataLabel:   { fontFamily: 'Sora_600SemiBold', fontSize: 14 },
  legalNote:   { flexDirection: 'row', gap: 10, borderWidth: 1, borderRadius: 14, padding: 14, marginTop: 4 },
  legalTxt:    { fontFamily: 'Sora_300Light', fontSize: 12, lineHeight: 18, flex: 1 },
});