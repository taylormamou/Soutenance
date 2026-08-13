// app/(app)/profile/edit.tsx
import { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Image, Alert, ActivityIndicator,
  KeyboardAvoidingView, Platform, Animated, SafeAreaView,
  Modal, FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFonts, Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold } from '@expo-google-fonts/sora';
import { useTheme } from 'src/constants/theme';
import { useAuth } from 'src/features/auth/authprovider';
import { supabase } from 'src/lib/supabase';
import { authService } from 'src/features/auth/authservice';
import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from "expo-file-system/legacy";
import { decode } from "base64-arraybuffer";


// ── Liste des pays (identique au register) ───────────────────────────────────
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

// ── Sélecteur de pays custom ────────────────────────────────────────────────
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
      <TouchableOpacity
        style={[cs.trigger, { backgroundColor: fieldBg, borderColor: fieldBorder }]}
        onPress={() => setOpen(true)}
        activeOpacity={0.8}
      >
        <Text style={cs.flag}>{selected.flag}</Text>
        <Text style={[cs.code, { color: theme.textPrimary }]}>+{selected.calling}</Text>
        <Text style={[cs.chevron, { color: theme.textSecondary }]}>▾</Text>
      </TouchableOpacity>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={[cs.backdrop, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[cs.sheet, { backgroundColor: theme.background }]}>
            <View style={[cs.sheetHeader, { borderBottomColor: theme.border }]}>
              <Text style={[cs.sheetTitle, { color: theme.textPrimary }]}>Choisir un pays</Text>
              <TouchableOpacity onPress={() => setOpen(false)}>
                <Text style={[cs.close, { color: theme.textSecondary }]}>✕</Text>
              </TouchableOpacity>
            </View>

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

export default function EditProfile() {
  const router = useRouter();
  const { theme, isDark } = useTheme();
  const { user, refreshUser } = useAuth();

  // ── Formulaire initialisé depuis le profil Supabase ──────────────────────────
  const [firstName,  setFirstName]  = useState(user?.prenom    ?? '');
  const [lastName,   setLastName]   = useState(user?.nom       ?? '');
  const [phone,      setPhone]      = useState('');
  const [avatarUri,  setAvatarUri]  = useState<string | null>(user?.avatar_url ?? null);
  const [avatarDirty, setAvatarDirty] = useState(false);

  // ── Extraction du pays depuis le téléphone existant ──────────────────────────
  const getCountryFromPhone = (telephone: string | null | undefined) => {
    if (!telephone) return COUNTRIES[0];
    for (const country of COUNTRIES) {
      if (telephone.startsWith(`+${country.calling}`)) {
        return country;
      }
    }
    return COUNTRIES[0];
  };

  const initialCountry = getCountryFromPhone(user?.telephone);
  const [selectedCountry, setSelectedCountry] = useState(initialCountry);

  // Extraction du numéro sans indicatif
  useEffect(() => {
    if (user?.telephone) {
      const withoutCode = user.telephone.replace(`+${selectedCountry.calling}`, '');
      setPhone(withoutCode);
    }
  }, [user?.telephone, selectedCountry.calling]);

  // ── Mot de passe ──────────────────────────────────────────────────────────────
  const [newPass,     setNewPass]     = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showNew,     setShowNew]     = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passSection, setPassSection] = useState(false);

  const [focused,  setFocused]  = useState<string | null>(null);
  const [loading,  setLoading]  = useState(false);

  // ── Animations ────────────────────────────────────────────────────────────────
  const fade       = useRef(new Animated.Value(0)).current;
  const slideY     = useRef(new Animated.Value(20)).current;
  const passHeight = useRef(new Animated.Value(0)).current;

  const [fontsLoaded] = useFonts({
    Sora_300Light, Sora_400Regular, Sora_600SemiBold, Sora_800ExtraBold,
  });

  useEffect(() => {
    if (!fontsLoaded) return;
    Animated.parallel([
      Animated.timing(fade,   { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(slideY, { toValue: 0, friction: 10, tension: 65, useNativeDriver: true }),
    ]).start();
  }, [fontsLoaded]);

  // ── Toggle accordion mot de passe ─────────────────────────────────────────────
  const togglePassSection = () => {
    const next = !passSection;
    setPassSection(next);
    Animated.spring(passHeight, {
      toValue: next ? 1 : 0,
      friction: 10, tension: 65, useNativeDriver: false,
    }).start();
  };

  // ── Sélection / capture photo ─────────────────────────────────────────────────
  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Permission refusée', 'Active l\'accès à la galerie dans les réglages.');
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, aspect: [1, 1], quality: 0.85,
    });
    if (!result.canceled) { setAvatarUri(result.assets[0].uri); setAvatarDirty(true); }
  };

  const pickFromCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Permission refusée', 'Active l\'accès à la caméra dans les réglages.');
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.85 });
    if (!result.canceled) { setAvatarUri(result.assets[0].uri); setAvatarDirty(true); }
  };

  const choosePhotoSource = () => {
    Alert.alert('Changer la photo', 'Choisir une source', [
      { text: '📷 Caméra',  onPress: pickFromCamera  },
      { text: '🖼 Galerie', onPress: pickFromGallery },
      { text: '❌ Annuler', style: 'cancel'           },
    ]);
  };

  // ── Upload avatar avec timestamp ────────────────────────────────────────────
// Dans app/(app)/profile/edit.tsx

const uploadAvatar = async (localUri: string): Promise<string | null> => {
  try {
    if (!user?.id) return null;

    const extension = localUri.split(".").pop() ?? "jpg";

    const filePath = `${user.id}/${Date.now()}.${extension}`;

    // Lire le fichier en Base64
    const base64 = await FileSystem.readAsStringAsync(localUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // Conversion Base64 -> ArrayBuffer
    const arrayBuffer = decode(base64);

    const { error } = await supabase.storage
      .from("avatars")
      .upload(filePath, arrayBuffer, {
        contentType: `image/${extension}`,
        upsert: true,
      });

    if (error) throw error;

    const {
      data: { publicUrl },
    } = supabase.storage
      .from("avatars")
      .getPublicUrl(filePath);

    return publicUrl;
  } catch (e: any) {
    console.error("[Avatar Upload]", e);

    Alert.alert(
      "Erreur Upload",
      "Impossible de mettre à jour la photo."
    );

    return null;
  }
};
  // ── Validation mot de passe ───────────────────────────────────────────────────
  const validatePassword = (): boolean => {
    if (!passSection || !newPass) return true;
    if (newPass.length < 8)      { Alert.alert('Trop court', 'Minimum 8 caractères.'); return false; }
    if (newPass !== confirmPass)  { Alert.alert('Non identiques', 'Les nouveaux mots de passe ne correspondent pas.'); return false; }
    return true;
  };


  // ── Sauvegarde ─────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!user) return;

    let newAvatarUrl: string | null = null;
    setLoading(true);

    try {
      // Upload avatar si modifié
      if (avatarDirty && avatarUri) {
        newAvatarUrl = await uploadAvatar(avatarUri);
      }

      // Construction du numéro complet avec indicatif
      const fullPhone = phone ? `+${selectedCountry.calling}${phone}` : null;

      const { error } = await supabase
        .from('profiles')
        .update({
          prenom: firstName.trim(),
          nom: lastName.trim(),
          telephone: fullPhone,                    // ← Correction ici
          avatar_url: newAvatarUrl || user.avatar_url,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id);

      if (error) throw error;

      await refreshUser();
      Alert.alert('Succès ✓', 'Ton profil a été mis à jour avec succès !');
      router.push('/(app)/profile');

    } catch (error: any) {
      Alert.alert('Erreur', error.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  if (!fontsLoaded) return null;

  // ── Couleurs dynamiques ───────────────────────────────────────────────────────
  const cardBg      = isDark ? 'rgba(255,255,255,0.04)' : theme.surface;
  const cardBorder  = isDark ? 'rgba(255,255,255,0.08)' : theme.border;
  const fieldBg     = isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC';
  const fieldBorder = isDark ? 'rgba(255,255,255,0.09)' : theme.border;
  const focusBg     = isDark ? 'rgba(99,102,241,0.06)'  : theme.primary + '0D';
  const glowColor   = isDark ? 'rgba(99,102,241,0.08)'  : 'rgba(99,102,241,0.05)';
  const cornerColor = isDark ? 'rgba(99,102,241,0.4)'   : theme.primary + '55';

  const passMaxHeight = passHeight.interpolate({ inputRange: [0, 1], outputRange: [0, 340] });

  const passStrength = newPass.length === 0 ? 0 : newPass.length < 4 ? 1 : newPass.length < 8 ? 2 : newPass.length < 12 ? 3 : 4;
  const passStrengthColor = ['#CBD5E1', theme.error, '#F59E0B', '#6366F1', theme.success][passStrength];
  const passStrengthLabel = ['', 'Faible', 'Moyen', 'Bon', 'Fort 💪'][passStrength];

  const avatarSource = avatarUri
    ? { uri: avatarUri }
    : { uri: `https://i.pravatar.cc/300?u=${user?.id}` };

  return (
    <View style={[s.root, { backgroundColor: theme.background }]}>
      <View style={[s.glow, { backgroundColor: glowColor }]} />
      <View style={[s.corner, s.cTL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cTR, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBL, { borderColor: cornerColor }]} />
      <View style={[s.corner, s.cBR, { borderColor: cornerColor }]} />

      <SafeAreaView>
        <View style={[s.header, { borderBottomColor: cardBorder }]}>
          <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
            <Ionicons name="chevron-back" size={24} color={theme.textPrimary} />
          </TouchableOpacity>
          <Text style={[s.headerTitle, { color: theme.textPrimary }]}>Modifier le profil</Text>
          <TouchableOpacity
            onPress={handleSave} disabled={loading}
            style={[s.saveHeaderBtn, { backgroundColor: theme.primary + '18', borderColor: theme.primary + '35' }]}
          >
            {loading
              ? <ActivityIndicator size="small" color={theme.primary} />
              : <Text style={[s.saveHeaderTxt, { color: theme.primary }]}>Sauver</Text>
            }
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={{ opacity: fade, transform: [{ translateY: slideY }] }}>

            {/* Avatar */}
            <View style={s.avatarSection}>
              <TouchableOpacity onPress={choosePhotoSource} activeOpacity={0.85} style={s.avatarWrap}>
                <Image source={avatarSource} style={s.avatar} />
                <LinearGradient colors={['transparent', 'rgba(0,0,0,0.45)']} style={s.avatarOverlay}>
                  {/* <Ionicons name="camera" size={20} color="#fff" /> */}
                </LinearGradient>
                <LinearGradient colors={[theme.primary, theme.primaryDark]} style={s.cameraBadge}>
                  <Ionicons name="camera" size={14} color="#fff" />
                </LinearGradient>
              </TouchableOpacity>
              <TouchableOpacity onPress={choosePhotoSource} style={{ marginTop: 10 }}>
                <Text style={[s.changePhotoTxt, { color: theme.primary }]}>Changer la photo</Text>
              </TouchableOpacity>
              {avatarDirty && (
                <View style={[s.pendingBadge, { backgroundColor: '#F59E0B18', borderColor: '#F59E0B40' }]}>
                  <Ionicons name="cloud-upload-outline" size={12} color="#F59E0B" />
                  <Text style={s.pendingTxt}>Photo en attente d'enregistrement</Text>
                </View>
              )}
            </View>

            {/* Section Identité */}
            <Text style={[s.sectionLabel, { color: theme.primary, borderBottomColor: cardBorder }]}>
              👤 Identité
            </Text>

            <View style={s.row}>
              <View style={{ flex: 1 }}>
                <Text style={[s.label, { color: theme.textSecondary }]}>Prénom</Text>
                <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder },
                  focused === 'firstName' && { borderColor: theme.primary, backgroundColor: focusBg }]}>
                  <TextInput
                    style={[s.input, { color: theme.textPrimary }]}
                    value={firstName}
                    onChangeText={setFirstName}
                    onFocus={() => setFocused('firstName')}
                    onBlur={() => setFocused(null)}
                    placeholderTextColor={theme.textSecondary + '80'}
                  />
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.label, { color: theme.textSecondary }]}>Nom</Text>
                <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder },
                  focused === 'lastName' && { borderColor: theme.primary, backgroundColor: focusBg }]}>
                  <TextInput
                    style={[s.input, { color: theme.textPrimary }]}
                    value={lastName}
                    onChangeText={setLastName}
                    onFocus={() => setFocused('lastName')}
                    onBlur={() => setFocused(null)}
                    placeholderTextColor={theme.textSecondary + '80'}
                  />
                </View>
              </View>
            </View>

            {/* Section Contact */}
            <Text style={[s.sectionLabel, { color: theme.primary, borderBottomColor: cardBorder, marginTop: 8 }]}>
              📬 Contact
            </Text>

            {/* Email — lecture seule */}
            <View style={s.fieldGroup}>
              <Text style={[s.label, { color: theme.textSecondary }]}>Email</Text>
              <View style={[s.field, { backgroundColor: fieldBg + '80', borderColor: fieldBorder + '60' }]}>
                <Ionicons name="mail-outline" size={16} color={theme.textSecondary} />
                <Text style={[s.input, { color: theme.textSecondary }]}>{user?.email ?? '—'}</Text>
                <Ionicons name="lock-closed-outline" size={13} color={theme.textSecondary + '60'} />
              </View>
            </View>

            {/* Téléphone avec CountrySelector */}
            <View style={s.fieldGroup}>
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
                  focused === 'phone' && { borderColor: theme.primary, backgroundColor: focusBg }]}>
                  <Ionicons name="call-outline" size={16} color={theme.textSecondary} />
                  <TextInput
                    style={[s.input, { color: theme.textPrimary }]}
                    value={phone}
                    onChangeText={setPhone}
                    onFocus={() => setFocused('phone')}
                    onBlur={() => setFocused(null)}
                    keyboardType="phone-pad"
                    placeholder="6 99 99 99 99"
                    placeholderTextColor={theme.textSecondary + '80'}
                  />
                </View>
              </View>
            </View>

            {/* Accordion mot de passe */}
            <Text style={[s.sectionLabel, { color: theme.primary, borderBottomColor: cardBorder, marginTop: 8 }]}>
              🔒 Sécurité
            </Text>

            <TouchableOpacity
              onPress={togglePassSection}
              style={[s.passToggle, { backgroundColor: cardBg, borderColor: passSection ? theme.primary + '50' : cardBorder }]}
              activeOpacity={0.8}
            >
              <View style={[s.passToggleIco, { backgroundColor: theme.primary + '18' }]}>
                <Ionicons name="lock-closed-outline" size={18} color={theme.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={[s.passToggleLabel, { color: theme.textPrimary }]}>Modifier le mot de passe</Text>
                <Text style={[s.passToggleDesc, { color: theme.textSecondary }]}>
                  {passSection ? 'Fermer la section' : 'Changer ton mot de passe actuel'}
                </Text>
              </View>
              <Ionicons name={passSection ? 'chevron-up' : 'chevron-down'} size={18} color={theme.textSecondary} />
            </TouchableOpacity>

            <Animated.View style={[s.passSection, { maxHeight: passMaxHeight, overflow: 'hidden' }]}>
              <View style={[s.passSectionInner, { backgroundColor: cardBg, borderColor: cardBorder }]}>
                <View style={s.fieldGroup}>
                  <Text style={[s.label, { color: theme.textSecondary }]}>Nouveau mot de passe</Text>
                  <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder },
                    focused === 'newPass' && { borderColor: theme.primary, backgroundColor: focusBg }]}>
                    <Ionicons name="lock-open-outline" size={16} color={theme.textSecondary} />
                    <TextInput
                      style={[s.input, { color: theme.textPrimary }]}
                      placeholder="Minimum 8 caractères"
                      placeholderTextColor={theme.textSecondary + '80'}
                      secureTextEntry={!showNew}
                      value={newPass}
                      onChangeText={setNewPass}
                      onFocus={() => setFocused('newPass')}
                      onBlur={() => setFocused(null)}
                    />
                    <TouchableOpacity onPress={() => setShowNew(!showNew)}>
                      <Ionicons name={showNew ? 'eye-off-outline' : 'eye-outline'} size={16} color={theme.textSecondary} />
                    </TouchableOpacity>
                  </View>
                  {newPass.length > 0 && (
                    <View style={s.strengthRow}>
                      {[1,2,3,4].map(i => (
                        <View key={i} style={[s.strengthBar, { backgroundColor: i <= passStrength ? passStrengthColor : cardBorder }]} />
                      ))}
                      <Text style={[s.strengthLabel, { color: passStrengthColor }]}>{passStrengthLabel}</Text>
                    </View>
                  )}
                </View>

                <View style={[s.fieldGroup, { marginBottom: 0 }]}>
                  <Text style={[s.label, { color: theme.textSecondary }]}>Confirmer</Text>
                  <View style={[s.field, { backgroundColor: fieldBg, borderColor: fieldBorder },
                    focused === 'confirmPass' && { borderColor: theme.primary, backgroundColor: focusBg },
                    confirmPass.length > 0 && { borderColor: newPass === confirmPass ? theme.success : theme.error }]}>
                    <Ionicons name="shield-checkmark-outline" size={16} color={theme.textSecondary} />
                    <TextInput
                      style={[s.input, { color: theme.textPrimary }]}
                      placeholder="Confirme le nouveau mot de passe"
                      placeholderTextColor={theme.textSecondary + '80'}
                      secureTextEntry={!showConfirm}
                      value={confirmPass}
                      onChangeText={setConfirmPass}
                      onFocus={() => setFocused('confirmPass')}
                      onBlur={() => setFocused(null)}
                    />
                    <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
                      <Ionicons name={showConfirm ? 'eye-off-outline' : 'eye-outline'} size={16} color={theme.textSecondary} />
                    </TouchableOpacity>
                  </View>
                  {confirmPass.length > 0 && (
                    <Text style={[s.matchHint, { color: newPass === confirmPass ? theme.success : theme.error }]}>
                      {newPass === confirmPass ? '✓ Les mots de passe correspondent' : '✗ Ne correspondent pas'}
                    </Text>
                  )}
                </View>
              </View>
            </Animated.View>

            {/* Bouton enregistrer */}
            <TouchableOpacity
              activeOpacity={0.88} onPress={handleSave}
              disabled={loading}
              style={[s.saveBtn, loading && { opacity: 0.6 }]}
            >
              <LinearGradient
                colors={[theme.primary, theme.primaryDark]}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={s.saveGrad}
              >
                {loading
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <>
                      <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
                      <Text style={s.saveTxt}>Enregistrer les modifications</Text>
                    </>
                }
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.back()} style={[s.cancelBtn, { borderColor: cardBorder }]}>
              <Text style={[s.cancelTxt, { color: theme.textSecondary }]}>Annuler</Text>
            </TouchableOpacity>

          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root:   { flex: 1 },
  glow:   { position: 'absolute', top: -80, right: -60, width: 220, height: 220, borderRadius: 110 },
  corner: { position: 'absolute', width: 16, height: 16, zIndex: 10 },
  cTL:    { top: 48, left: 24,  borderTopWidth: 1,    borderLeftWidth: 1  },
  cTR:    { top: 48, right: 24, borderTopWidth: 1,    borderRightWidth: 1 },
  cBL:    { bottom: 32, left: 24,  borderBottomWidth: 1, borderLeftWidth: 1  },
  cBR:    { bottom: 32, right: 24, borderBottomWidth: 1, borderRightWidth: 1 },
  header:       { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1 },
  backBtn:      { padding: 4, marginRight: 8 },
  headerTitle:  { flex: 1, fontFamily: 'Sora_800ExtraBold', fontSize: 20, letterSpacing: -0.5 },
  saveHeaderBtn:{ borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 7 },
  saveHeaderTxt:{ fontFamily: 'Sora_600SemiBold', fontSize: 13 },
  scroll:       { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100 },
  avatarSection:  { alignItems: 'center', marginBottom: 28 },
  avatarWrap:     { position: 'relative', width: 104, height: 104 },
  avatar:         { width: 104, height: 104, borderRadius: 30 },
  avatarOverlay:  { position: 'absolute', bottom: 0, left: 0, right: 0, height: 40, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, alignItems: 'center', justifyContent: 'center' },
  cameraBadge:    { position: 'absolute', bottom: -6, right: -6, width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  changePhotoTxt: { fontFamily: 'Sora_600SemiBold', fontSize: 14 },
  pendingBadge:   { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 4, marginTop: 8 },
  pendingTxt:     { fontFamily: 'Sora_300Light', fontSize: 11, color: '#F59E0B' },
  sectionLabel:   { fontFamily: 'Sora_600SemiBold', fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 14, paddingBottom: 8, borderBottomWidth: 1 },
  row:            { flexDirection: 'row', gap: 10, marginBottom: 14 },
  fieldGroup:     { marginBottom: 14 },
  label:          { fontFamily: 'Sora_400Regular', fontSize: 12, marginBottom: 6 },
  field:          { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 13, paddingHorizontal: 14, paddingVertical: 2 },
  input:          { flex: 1, fontFamily: 'Sora_400Regular', fontSize: 15, paddingVertical: 13 },
  phoneRow:       { flexDirection: 'row', gap: 10 },
  passToggle:      { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 16, padding: 14, marginBottom: 4 },
  passToggleIco:   { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  passToggleLabel: { fontFamily: 'Sora_600SemiBold', fontSize: 14 },
  passToggleDesc:  { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 1 },
  passSection:     { marginBottom: 14 },
  passSectionInner:{ borderWidth: 1, borderRadius: 16, padding: 16 },
  strengthRow:     { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  strengthBar:     { flex: 1, height: 3, borderRadius: 2 },
  strengthLabel:   { fontFamily: 'Sora_300Light', fontSize: 11, minWidth: 45 },
  matchHint:       { fontFamily: 'Sora_400Regular', fontSize: 12, marginTop: 5 },
  saveBtn:   { marginTop: 12, marginBottom: 10 },
  saveGrad:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 15, borderRadius: 14 },
  saveTxt:   { fontFamily: 'Sora_600SemiBold', fontSize: 16, color: '#fff' },
  cancelBtn: { alignItems: 'center', borderWidth: 1, borderRadius: 14, paddingVertical: 13 },
  cancelTxt: { fontFamily: 'Sora_400Regular', fontSize: 15 },
});