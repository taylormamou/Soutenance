// app/(app)/profile/index.tsx
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from 'src/constants/theme';
import { useRouter } from 'expo-router';
import { useAuth } from 'src/features/auth/authprovider';

export default function ProfileScreen() {
  const { theme }      = useTheme();
  const { user, logout } = useAuth();
  const router           = useRouter();

  // Fallback si le profil n'est pas encore chargé
  const displayName  = user ? `${user.prenom} ${user.nom}` : '—';
  const username     = user?.email?.split('@')[0] ?? '—';
  const avatarUrl = user?.avatarUrl
  ? user.avatarUrl.includes('?t=')
    ? user.avatarUrl                           // déjà un timestamp → ok
    : `${user.avatarUrl}?t=${user.id}`         // fallback stable (id = stable, pas de re-render)
  : `https://i.pravatar.cc/300?u=${user?.id}`;

  const joinedDate   = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })
    : '—';

  const handleLogout = () => {
    Alert.alert(
      'Se déconnecter',
      'Es-tu sûr de vouloir te déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
    >
      {/* En-tête profil */}
      <View style={styles.header}>
        <Image source={{ uri: avatarUrl }} style={styles.avatar} />
        <Text style={[styles.name, { color: theme.textPrimary }]}>{displayName}</Text>
        <Text style={[styles.username, { color: theme.textSecondary }]}>@{username}</Text>

        <TouchableOpacity
          style={[styles.editBtn, { borderColor: theme.primary + '40' }]}
          onPress={() => router.push('/(app)/profile/edit')}
        >
          <Ionicons name="pencil" size={18} color={theme.primary} />
          <Text style={{ color: theme.primary, marginLeft: 6, fontFamily: 'Sora_400Regular' }}>
            Modifier
          </Text>
        </TouchableOpacity>
      </View>

      {/* Infos personnelles */}
      <View style={[styles.card, { backgroundColor: theme.surface + '0A', borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Informations</Text>

        <View style={styles.infoRow}>
          <Ionicons name="mail-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.infoText, { color: theme.textPrimary }]}>{user?.email ?? '—'}</Text>
        </View>

        {user?.telephone && (
          <View style={styles.infoRow}>
            <Ionicons name="call-outline" size={20} color={theme.textSecondary} />
            <Text style={[styles.infoText, { color: theme.textPrimary }]}>{user.telephone}</Text>
          </View>
        )}

        <View style={styles.infoRow}>
          <Ionicons name="hand-left-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.infoText, { color: theme.textPrimary }]}>
            LSF — {user?.niveauLSF ?? '—'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="calendar-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.infoText, { color: theme.textPrimary }]}>
            Membre depuis {joinedDate}
          </Text>
        </View>
      </View>

      {/* Statistiques */}
      <View style={[styles.card, { backgroundColor: theme.surface + '0A', borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Ton activité</Text>

        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.primary }]}>0</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Détections</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.accent }]}>0</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Traductions</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#10B981' }]}>{user?.xp ?? 0}</Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>XP</Text>
          </View>
        </View>
      </View>

      {/* Préférences */}
      <View style={[styles.card, { backgroundColor: theme.surface + '0A', borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Préférences rapides</Text>

        {[
          { icon: 'moon-outline',            label: 'Mode sombre',      route: '/(app)/settings/appearance' },
          { icon: 'language-outline',        label: 'Langue',           route: '/(app)/settings/language'   },
          { icon: 'shield-checkmark-outline',label: 'Confidentialité',  route: '/(app)/settings/privacy'    },
        ].map((item, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.preferenceRow, i === 0 && { borderTopWidth: 0 }]}
            onPress={() => router.push(item.route as any)}
          >
            <Ionicons name={item.icon as any} size={22} color={theme.primary} />
            <Text style={[styles.preferenceText, { color: theme.textPrimary }]}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={20} color={theme.textSecondary} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Bouton déconnexion */}
      <TouchableOpacity
        style={[styles.logoutBtn, { backgroundColor: theme.error + '15', borderColor: theme.error + '30' }]}
        onPress={handleLogout}
      >
        <Ionicons name="log-out-outline" size={20} color={theme.error} />
        <Text style={[styles.logoutText, { color: theme.error }]}>Se déconnecter</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container:  { flex: 1 },
  content:    { padding: 24, paddingBottom: 100 },
  header:     { alignItems: 'center', marginBottom: 32 },
  avatar:     { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: '#6366F1' },
  name:       { fontFamily: 'Sora_800ExtraBold', fontSize: 26, marginTop: 12 },
  username:   { fontFamily: 'Sora_400Regular', fontSize: 16, marginTop: 4 },
  editBtn:    { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1 },
  card:       { borderWidth: 1, borderRadius: 20, padding: 20, marginBottom: 20 },
  cardTitle:  { fontFamily: 'Sora_600SemiBold', fontSize: 17, marginBottom: 16 },
  infoRow:    { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  infoText:   { fontFamily: 'Sora_400Regular', fontSize: 15 },
  statsGrid:  { flexDirection: 'row', justifyContent: 'space-between' },
  statItem:   { alignItems: 'center', flex: 1 },
  statValue:  { fontFamily: 'Sora_800ExtraBold', fontSize: 24 },
  statLabel:  { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 4 },
  preferenceRow: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    paddingVertical: 12, borderTopWidth: 1,
    borderTopColor: 'rgba(148,163,184,0.15)',
  },
  preferenceText: { fontFamily: 'Sora_400Regular', fontSize: 15, flex: 1 },
  logoutBtn:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 16, borderWidth: 1, borderRadius: 16 },
  logoutText: { fontFamily: 'Sora_600SemiBold', fontSize: 16 },
});