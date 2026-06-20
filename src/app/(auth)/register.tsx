// app/(auth)/register.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  Animated, KeyboardAvoidingView, Platform, ScrollView, Alert,
  Modal, FlatList, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  useFonts, Sora_300Light, Sora_400Regular,
  Sora_600SemiBold, Sora_800ExtraBold,
} from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useAuth } from 'src/features/auth/authprovider';

// ── Pays fréquents + liste étendue ───────────────────────────────────────────
const COUNTRIES = [
  { code: 'CM', flag: '🇨🇲', name: 'Cameroun',        calling: '237' },
  { code: 'FR', flag: '🇫🇷', name: 'France',           calling: '33'  },
  { code: 'BE', flag: '🇧🇪', name: 'Belgique',         calling: '32'  },
  { code: 'CH', flag: '🇨🇭', name: 'Suisse',           calling: '41'  },
  { code: 'SN', flag: '🇸🇳', name: 'Sénégal',          calling: '221' },
  { code: 'CI', flag: '🇨🇮', name: 'Côte d\'Ivoire',   calling: '225' },
  { code: 'ML', flag: '🇲🇱', name: 'Mali',             calling: '223' },
  { code: 'BJ', flag: '🇧🇯', name: 'Bénin',            calling: '229' },
  { code: 'BF', flag: '🇧🇫', name: 'Burkina Faso',     calling: '226' },
  { code: 'TG', flag: '🇹🇬', name: 'Togo',             calling: '228' },
  { code: 'GA', flag: '🇬🇦', name: 'Gabon',            calling: '241' },
  { code: 'CG', flag: '🇨🇬', name: 'Congo',            calling: '242' },
  { code: 'CD', flag: '🇨🇩', name: 'Congo (RDC)',       calling: '243' },
  { code: 'MG', flag: '🇲🇬', name: 'Madagascar',       calling: '261' },
  { code: 'MA', flag: '🇲🇦', name: 'Maroc',            calling: '212' },
  { code: 'DZ', flag: '🇩🇿', name: 'Algérie',          calling: '213' },
  { code: 'TN', flag: '🇹🇳', name: 'Tunisie',          calling: '216' },
  { code: 'US', flag: '🇺🇸', name: 'États-Unis',       calling: '1'   },
  { code: 'CA', flag: '🇨🇦', name: 'Canada',           calling: '1'   },
  { code: 'GB', flag: '🇬🇧', name: 'Royaume-Uni',      calling: '44'  },
  { code: 'DE', flag: '🇩🇪', name: 'Allemagne',        calling: '49'  },
  { code: 'ES', flag: '🇪🇸', name: 'Espagne',          calling: '34'  },
  { code: 'IT', flag: '🇮🇹', name: 'Italie',           calling: '39'  },
  { code: 'PT', flag: '🇵🇹', name: 'Portugal',         calling: '351' },
  { code: 'NG', flag: '🇳🇬', name: 'Nigeria',          calling: '234' },
  { code: 'GH', flag: '🇬🇭', name: 'Ghana',            calling: '233' },
  { code: 'KE', flag: '🇰🇪', name: 'Kenya',            calling: '254' },
  { code: 'ET', flag: '🇪🇹', name: 'Éthiopie',         calling: '251' },
  { code: 'ZA', flag: '🇿🇦', name: 'Afrique du Sud',   calling: '27'  },
  { code: 'BR', flag: '🇧🇷', name: 'Brésil',           calling: '55'  },
  { code: 'MX', flag: '🇲🇽', name: 'Mexique',          calling: '52'  },
  { code: 'JP', flag: '🇯🇵', name: 'Japon',            calling: '81'  },
  { code: 'CN', flag: '🇨🇳', name: 'Chine',            calling: '86'  },
  { code: 'IN', flag: '🇮🇳', name: 'Inde',             calling: '91'  },
];

// Niveaux LSF
const SIGN_LEVELS = ['Débutant', 'Intermédiaire', 'Avancé', 'Natif / Sourd'];

// Profils utilisateur
const ROLES = [
  { id: 'learner',     label: '🎓 Apprenant'           },
  { id: 'interpreter', label: '🤝 Interprète'           },
  { id: 'deaf',        label: '🤟 Sourd / Malentendant' },
  { id: 'researcher',  label: '🔬 Chercheur'            },
];

// ── Sélecteur de pays custom (remplace CountryPicker) ────────────────────────
function CountrySelector({
  selected, onSelect, fieldBg, fieldBorder, theme, isDark,
}: {
  selected: typeof COUNTRIES[0];
  onSelect: (c: typeof COUNTRIES[0]) => void;
  fieldBg: string; fieldBorder: string;
  theme: any; isDark: boolean;
}) {
  const [open,   setOpen]   = useState(false);
  const [search, setSearch] = useState('');

  const filtered = COUNTRIES.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.calling.includes(search)
  );

  return (
    <>
      {/* Bouton déclencheur */}
      <TouchableOpacity
        style={[cs.trigger, { backgroundColor: fieldBg, borderColor: fieldBorder }]}
        onPress={() => setOpen(true)}
        activeOpacity={0.8}
      >
        <Text style={cs.flag}>{selected.flag}</Text>
        <Text style={[cs.code, { color: theme.textPrimary }]}>+{selected.calling}</Text>
        <Text style={[cs.chevron, { color: theme.textSecondary }]}>▾</Text>
      </TouchableOpacity>

      {/* Modal de sélection */}
      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={[cs.backdrop, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[cs.sheet, { backgroundColor: theme.background }]}>

            {/* Header modal */}
            <View style={[cs.sheetHeader, { borderBottomColor: theme.border }]}>
              <Text style={[cs.sheetTitle, { color: theme.textPrimary }]}>Choisir un pays</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Text style={[cs.close, { color: theme.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

            {/* Recherche */}
            <View style={[cs.searchBox, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : theme.surface, borderColor: theme.border }]}>
              <Text style={{ fontSize: 15 }}>🔍</Text>
              <TextInput
                style={[cs.searchInput, { color: theme.textPrimary }]}
                placeholder="Rechercher..."
                placeholderTextColor={theme.textSecondary + '80'}
                value={search}
                onChangeText={setSearch}
                autoFocus
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Text style={{ color: theme.textSecondary }}>✕</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Liste */}
            <FlatList
              data={filtered}
              keyExtractor={item => item.code}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    cs.countryRow,
                    { borderBottomColor: theme.border },
                    item.code === selected.code && { backgroundColor: theme.primary + '12' },
                  ]}
                  onPress={() => { onSelect(item); setOpen(false); setSearch(''); }}
                >
                  <Text style={cs.rowFlag}>{item.flag}</Text>
                  <Text style={[cs.rowName, { color: theme.textPrimary }]}>{item.name}</Text>
                  <Text style={[cs.rowCode, { color: theme.textSecondary }]}>+{item.calling}</Text>
                  {item.code === selected.code && (
                    <Text style={[cs.check, { color: theme.primary }]}>✓</Text>
                  )}
                </TouchableOpacity>
              )}
            />
          </View>
        </View>
      </Modal>
    </>
  );
}

// ── Styles CountrySelector ────────────────────────────────────────────────────
const cs = StyleSheet.create({
  trigger:     { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 13, paddingHorizontal: 12, paddingVertical: 13 },
  flag:        { fontSize: 20 },
  code:        { fontFamily: 'Sora_600SemiBold', fontSize: 14 },
  chevron:     { fontSize: 10 },
  backdrop:    { flex: 1, justifyContent: 'flex-end' },
  sheet:       { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 8, maxHeight: '75%' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  sheetTitle:  { fontFamily: 'Sora_600SemiBold', fontSize: 17 },
  close:       { fontSize: 18, padding: 4 },
  searchBox:   { flexDirection: 'row', alignItems: 'center', gap: 10, margin: 12, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  searchInput: { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15 },
  countryRow:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, gap: 12 },
  rowFlag:     { fontSize: 22, width: 30 },
  rowName:     { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15 },
  rowCode:     { fontFamily: 'Sora_300Light', fontSize: 13 },
  check:       { fontFamily: 'Sora_600SemiBold', fontSize: 16 },
});

// ── Composant principal Register ─────────────────────────────────────────────
export default function Register() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { register } = useAuth();

  const [firstName,       setFirstName]       = useState('');
  const [lastName,        setLastName]        = useState('');
  const [email,           setEmail]           = useState('');
  const [phone,           setPhone]           = useState('');
  const [password,        setPassword]        = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass,        setShowPass]        = useState(false);
  const [showConfirm,     setShowConfirm]     = useState(false);
  const [focused,         setFocused]         = useState<string | null>(null);
  const [acceptedPolicy,  setAcceptedPolicy]  = useState(false);
  const [signLevel,       setSignLevel]       = useState('');
  const [selectedRole,    setSelectedRole]    = useState('');
  const [loading,         setLoading]         = useState(false);

  // Pays sélectionné — Cameroun par défaut
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES[0]);

  const fade  = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(20)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade,  { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(slide, { toValue: 0, friction: 10, tension: 65, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleRegister = async () => {
    if (!firstName || !lastName || !email || !phone || !password || !confirmPassword)
      return Alert.alert('Champs requis', 'Remplis tous les champs obligatoires.');
    if (password !== confirmPassword)
      return Alert.alert('Erreur', 'Les mots de passe ne correspondent pas.');
    if (password.length < 8)
      return Alert.alert('Mot de passe faible', 'Minimum 8 caractères requis.');
    if (!acceptedPolicy)
      return Alert.alert('Politique requise', 'Accepte les conditions pour continuer.');

    setLoading(true);
    try {
      await register({
        prenom:    firstName,
        nom:       lastName,
        email,
        password,
        telephone: `+${selectedCountry.calling}${phone}`,
        niveauLSF: signLevel
          ? (signLevel.toLowerCase()
              .normalize('NFD').replace(/[\u0300-\u036f]/g, '')  // retire accents
              .replace(' / sourd', '')
              .trim() as any)
          : 'debutant',
        role: (selectedRole || 'learner') as any,
      });
      Alert.alert('Compte créé !', 'Tu peux maintenant te connecter.');
      router.replace('/(auth)/login');
    } catch (e: any) {
      Alert.alert("Erreur d'inscription", e.message);
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) return null;

  // Couleurs dynamiques
  const glowColor    = isDark ? 'rgba(99,102,241,0.1)'  : 'rgba(99,102,241,0.06)';
  const cornerColor  = isDark ? 'rgba(99,102,241,0.4)'  : theme.primary + '55';
  const fieldBg      = isDark ? 'rgba(255,255,255,0.05)' : theme.surface;
  const fieldBorder  = isDark ? 'rgba(255,255,255,0.09)' : theme.border;
  const fieldFocusBg = isDark ? 'rgba(99,102,241,0.06)'  : theme.primary + '0D';
  const sectionColor = isDark ? 'rgba(255,255,255,0.07)' : theme.border;

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <View style={[s.glow, { backgroundColor: glowColor }]} />
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBR, { borderColor: cornerColor }]} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }] }}>

            {/* En-tête */}
            <View style={s.header}>
              <Text style={[s.title, { color: theme.textPrimary }]}>Créer un compte</Text>
              <Text style={[s.sub, { color: theme.textSecondary }]}>
                Rejoins la communauté Miroir IA
              </Text>
            </View>

            {/* ── SECTION 1 : Identité ── */}
            <Text style={[s.sectionTitle, { color: theme.primary, borderBottomColor: sectionColor }]}>
              👤 Identité
            </Text>

            {/* Prénom + Nom */}
            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={[s.label, { color: theme.textSecondary }]}>Prénom</Text>
                <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder },
                  focused === 'firstName' && { borderColor: theme.primary, backgroundColor: fieldFocusBg }]}>
                  <TextInput
                    style={[s.input, { color: theme.textPrimary }]}
                    placeholder="Prénom"
                    placeholderTextColor={theme.textSecondary + '80'}
                    value={firstName}
                    onChangeText={setFirstName}
                    onFocus={() => setFocused('firstName')}
                    onBlur={() => setFocused(null)}
                  />
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.label, { color: theme.textSecondary }]}>Nom</Text>
                <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder },
                  focused === 'lastName' && { borderColor: theme.primary, backgroundColor: fieldFocusBg }]}>
                  <TextInput
                    style={[s.input, { color: theme.textPrimary }]}
                    placeholder="Nom"
                    placeholderTextColor={theme.textSecondary + '80'}
                    value={lastName}
                    onChangeText={setLastName}
                    onFocus={() => setFocused('lastName')}
                    onBlur={() => setFocused(null)}
                  />
                </View>
              </View>
            </View>

            {/* Email */}
            <Text style={[s.label, { color: theme.textSecondary }]}>Email</Text>
            <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder },
              focused === 'email' && { borderColor: theme.primary, backgroundColor: fieldFocusBg }]}>
              <Text style={s.ico}>✉</Text>
              <TextInput
                style={[s.input, { color: theme.textPrimary }]}
                placeholder="ton@email.com"
                placeholderTextColor={theme.textSecondary + '80'}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocused('email')}
                onBlur={() => setFocused(null)}
              />
            </View>

            {/* Téléphone — sélecteur custom sans jcenter */}
            <Text style={[s.label, { color: theme.textSecondary }]}>Téléphone</Text>
            <View style={s.phoneRow}>
              <CountrySelector
                selected={selectedCountry}
                onSelect={setSelectedCountry}
                fieldBg={fieldBg}
                fieldBorder={fieldBorder}
                theme={theme}
                isDark={isDark}
              />
              <View style={[s.field, { flex: 1, backgroundColor: fieldBg, borderColor: fieldBorder },
                focused === 'phone' && { borderColor: theme.primary, backgroundColor: fieldFocusBg }]}>
                <Text style={s.ico}>📱</Text>
                <TextInput
                  style={[s.input, { color: theme.textPrimary }]}
                  placeholder="6 99 99 99 99"
                  placeholderTextColor={theme.textSecondary + '80'}
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                  onFocus={() => setFocused('phone')}
                  onBlur={() => setFocused(null)}
                />
              </View>
            </View>

            {/* ── SECTION 2 : Profil LSF ── */}
            <Text style={[s.sectionTitle, { color: theme.primary, borderBottomColor: sectionColor, marginTop: 12 }]}>
              🤟 Profil Langue des Signes
            </Text>

            <Text style={[s.label, { color: theme.textSecondary }]}>Tu es...</Text>
            <View style={s.chipsRow}>
              {ROLES.map((r) => (
                <TouchableOpacity
                  key={r.id}
                  style={[s.chip,
                    { borderColor: fieldBorder, backgroundColor: fieldBg },
                    selectedRole === r.id && { borderColor: theme.primary, backgroundColor: theme.primary + '18' },
                  ]}
                  onPress={() => setSelectedRole(r.id)}
                >
                  <Text style={[s.chipText,
                    { color: selectedRole === r.id ? theme.primary : theme.textSecondary }]}>
                    {r.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[s.label, { color: theme.textSecondary, marginTop: 12 }]}>
              Niveau en langue des signes
            </Text>
            <View style={s.chipsRow}>
              {SIGN_LEVELS.map((lvl) => (
                <TouchableOpacity
                  key={lvl}
                  style={[s.chip,
                    { borderColor: fieldBorder, backgroundColor: fieldBg },
                    signLevel === lvl && { borderColor: theme.accent, backgroundColor: theme.accent + '18' },
                  ]}
                  onPress={() => setSignLevel(lvl)}
                >
                  <Text style={[s.chipText,
                    { color: signLevel === lvl ? theme.accent : theme.textSecondary }]}>
                    {lvl}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* ── SECTION 3 : Sécurité ── */}
            <Text style={[s.sectionTitle, { color: theme.primary, borderBottomColor: sectionColor, marginTop: 12 }]}>
              🔒 Sécurité
            </Text>

            <Text style={[s.label, { color: theme.textSecondary }]}>Mot de passe</Text>
            <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder },
              focused === 'pass' && { borderColor: theme.primary, backgroundColor: fieldFocusBg }]}>
              <Text style={s.ico}>🔒</Text>
              <TextInput
                style={[s.input, { color: theme.textPrimary }]}
                placeholder="Minimum 8 caractères"
                placeholderTextColor={theme.textSecondary + '80'}
                secureTextEntry={!showPass}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocused('pass')}
                onBlur={() => setFocused(null)}
              />
              <TouchableOpacity onPress={() => setShowPass(!showPass)}>
                <Text style={s.ico}>{showPass ? '🙈' : '👁'}</Text>
              </TouchableOpacity>
            </View>

            <Text style={[s.label, { color: theme.textSecondary }]}>Confirmer</Text>
            <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder },
              focused === 'confirm' && { borderColor: theme.primary, backgroundColor: fieldFocusBg }]}>
              <Text style={s.ico}>🔒</Text>
              <TextInput
                style={[s.input, { color: theme.textPrimary }]}
                placeholder="Confirme ton mot de passe"
                placeholderTextColor={theme.textSecondary + '80'}
                secureTextEntry={!showConfirm}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                onFocus={() => setFocused('confirm')}
                onBlur={() => setFocused(null)}
              />
              <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
                <Text style={s.ico}>{showConfirm ? '🙈' : '👁'}</Text>
              </TouchableOpacity>
            </View>

            {/* Politique */}
            <TouchableOpacity
              style={s.policyRow}
              onPress={() => setAcceptedPolicy(!acceptedPolicy)}
              activeOpacity={0.8}
            >
              <View style={[s.checkbox,
                { borderColor: theme.textSecondary + '60' },
                acceptedPolicy && { backgroundColor: theme.primary, borderColor: theme.primary }]}>
                {acceptedPolicy && <Text style={s.checkmark}>✓</Text>}
              </View>
              <Text style={[s.policyText, { color: theme.textSecondary }]}>
                J'accepte la{' '}
                <Text style={{ color: theme.accent }}>politique de confidentialité</Text>
                {' '}et les{' '}
                <Text style={{ color: theme.accent }}>conditions d'utilisation</Text>
              </Text>
            </TouchableOpacity>

            {/* Bouton */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleRegister}
              disabled={!acceptedPolicy || loading}
              style={[s.btnWrap, (!acceptedPolicy || loading) && { opacity: 0.5 }]}
            >
              <LinearGradient
                colors={[theme.primary, theme.primaryDark]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={s.btn}
              >
                {loading
                  ? <ActivityIndicator color="#fff" />
                  : <><Text style={s.btnText}>Créer mon compte</Text><Text style={s.btnArrow}>→</Text></>
                }
              </LinearGradient>
            </TouchableOpacity>

            {/* Lien connexion */}
            <View style={s.loginRow}>
              <Text style={[s.loginText, { color: theme.textSecondary }]}>Déjà un compte ? </Text>
              <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
                <Text style={[s.loginLink, { color: theme.primary }]}>Se connecter</Text>
              </TouchableOpacity>
            </View>

          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1 },
  glow:   { position: 'absolute', top: -120, alignSelf: 'center', width: 280, height: 280, borderRadius: 140 },
  corner: { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL:    { top: 48, left: 24,  borderTopWidth: 1,    borderLeftWidth: 1  },
  cTR:    { top: 48, right: 24, borderTopWidth: 1,    borderRightWidth: 1 },
  cBL:    { bottom: 32, left: 24,  borderBottomWidth: 1, borderLeftWidth: 1  },
  cBR:    { bottom: 32, right: 24, borderBottomWidth: 1, borderRightWidth: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: 24, paddingVertical: 72 },
  header: { marginBottom: 28, alignItems: 'center' },
  title:  { fontFamily: 'Sora_800ExtraBold', fontSize: 30, letterSpacing: -0.8 },
  sub:    { fontFamily: 'Sora_300Light', fontSize: 14, marginTop: 6 },
  sectionTitle: {
    fontFamily: 'Sora_600SemiBold', fontSize: 13, letterSpacing: 0.5,
    textTransform: 'uppercase', marginBottom: 16, paddingBottom: 8, borderBottomWidth: 1,
  },
  row:      { flexDirection: 'row', gap: 12, marginBottom: 14 },
  label:    { fontFamily: 'Sora_400Regular', fontSize: 12, marginBottom: 6 },
  field:    { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 2, marginBottom: 14 },
  ico:      { fontSize: 15 },
  input:    { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15, paddingVertical: 13 },
  phoneRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip:     { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  chipText: { fontFamily: 'Sora_400Regular', fontSize: 13 },
  policyRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 24, marginTop: 8 },
  checkbox:  { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  checkmark: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  policyText:{ fontFamily: 'Sora_400Regular', fontSize: 13, lineHeight: 20, flex: 1 },
  btnWrap:  { marginBottom: 28 },
  btn:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 15, borderRadius: 13 },
  btnText:  { fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },
  btnArrow: { fontSize: 17, color: 'rgba(255,255,255,0.65)' },
  loginRow: { flexDirection: 'row', justifyContent: 'center' },
  loginText:{ fontFamily: 'Sora_300Light', fontSize: 14 },
  loginLink:{ fontFamily: 'Sora_600SemiBold', fontSize: 14 },
});