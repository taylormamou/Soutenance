// app/(app)/profile/index.tsx
import { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from 'src/constants/theme';
import { useRouter, useFocusEffect } from 'expo-router';
import { useAuth } from 'src/features/auth/authprovider';
import { statsService, UserStats } from 'src/features/stats/statsService';

export default function ProfileScreen() {
  const { theme } = useTheme();
  const { user, refreshUser } = useAuth();
  const router = useRouter();

  const [stats, setStats] = useState<UserStats>({
    detections: 0,
    translations: 0,
    xp: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);

  // Rafraîchir profil + stats à chaque retour sur la page
  useFocusEffect(
    useCallback(() => {
      refreshUser();

      if (!user?.id) {
        setStatsLoading(false);
        return;
      }

      let cancelled = false;
      (async () => {
        setStatsLoading(true);
        try {
          const data = await statsService.getUserStats(user.id);
          if (!cancelled) setStats(data);
        } catch (e) {
          console.error('Erreur stats profil', e);
        } finally {
          if (!cancelled) setStatsLoading(false);
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [user?.id, refreshUser])
  );

  const avatarUrl = user?.avatar_url
    ? `${user.avatar_url}?t=${Date.now()}`
    : `https://i.pravatar.cc/300?u=${user?.id || 'default'}`;

  const displayName = user
    ? `${user.prenom || ''} ${user.nom || ''}`.trim() || 'Utilisateur'
    : 'Utilisateur';

  const username = user?.email?.split('@')[0] ?? '—';
  const joinedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('fr-FR', {
        month: 'long',
        year: 'numeric',
      })
    : '—';

  const handleLogout = () => {
    router.push('/(app)/profile/logout');
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Header Profil */}
      <View style={styles.header}>
        <Image
          source={{ uri: avatarUrl }}
          style={styles.avatar}
          key={avatarUrl}
        />
        <Text style={[styles.name, { color: theme.textPrimary }]}>{displayName}</Text>
        <Text style={[styles.username, { color: theme.textSecondary }]}>@{username}</Text>

        <TouchableOpacity
          style={[styles.editBtn, { borderColor: theme.primary + '40' }]}
          onPress={() => router.push('/(app)/profile/edit')}
        >
          <Ionicons name="pencil" size={18} color={theme.primary} />
          <Text style={{ color: theme.primary, marginLeft: 6, fontFamily: 'Sora_400Regular' }}>
            Modifier le profil
          </Text>
        </TouchableOpacity>
      </View>

      {/* Informations personnelles */}
      <View style={[styles.card, { backgroundColor: theme.surface + '0A', borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Informations</Text>

        <View style={styles.infoRow}>
          <Ionicons name="mail-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.infoText, { color: theme.textPrimary }]}>{user?.email ?? '—'}</Text>
        </View>

        {user?.telephone ? (
          <View style={styles.infoRow}>
            <Ionicons name="call-outline" size={20} color={theme.textSecondary} />
            <Text style={[styles.infoText, { color: theme.textPrimary }]}>
              {user.telephone}
            </Text>
          </View>
        ) : null}

        <View style={styles.infoRow}>
          <Ionicons name="hand-left-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.infoText, { color: theme.textPrimary }]}>
            LSF — {user?.niveau_lsf ?? 'Non défini'}
          </Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="calendar-outline" size={20} color={theme.textSecondary} />
          <Text style={[styles.infoText, { color: theme.textPrimary }]}>
            Membre depuis {joinedDate}
          </Text>
        </View>
      </View>

      {/* Activité réelle */}
      <View style={[styles.card, { backgroundColor: theme.surface + '0A', borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Ton activité</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.primary }]}>
              {statsLoading ? '—' : stats.detections}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Détections</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.accent }]}>
              {statsLoading ? '—' : stats.translations}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Traductions</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#10B981' }]}>
              {statsLoading ? '—' : stats.xp}
            </Text>
            <Text style={[styles.statLabel, { color: theme.textSecondary }]}>XP</Text>
          </View>
        </View>
      </View>

      {/* Préférences rapides */}
      <View style={[styles.card, { backgroundColor: theme.surface + '0A', borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Préférences rapides</Text>
        {[
          { icon: 'moon-outline', label: 'Mode sombre', route: '/(app)/settings/appearance' },
          { icon: 'language-outline', label: 'Langue', route: '/(app)/settings/language' },
          { icon: 'shield-checkmark-outline', label: 'Confidentialité', route: '/(app)/settings/privacy' },
        ].map((item, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.preferenceRow, i === 0 && { borderTopWidth: 0 }]}
            onPress={() => router.push(item.route as any)}
          >
            <Ionicons name={item.icon as any} size={22} color={theme.primary} />
            <Text style={[styles.preferenceText, { color: theme.textPrimary }]}>
              {item.label}
            </Text>
            <Ionicons name="chevron-forward" size={20} color={theme.textSecondary} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Déconnexion */}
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
  container: { flex: 1 },
  content: { padding: 24, paddingBottom: 100 },
  header: { alignItems: 'center', marginBottom: 32 },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: '#6366F1',
    top: 15,
  },
  name: { fontFamily: 'Sora_800ExtraBold', fontSize: 26, marginTop: 16 },
  username: { fontFamily: 'Sora_400Regular', fontSize: 16, marginTop: 4 },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
  },
  card: { borderWidth: 1, borderRadius: 20, padding: 20, marginBottom: 20 },
  cardTitle: { fontFamily: 'Sora_600SemiBold', fontSize: 17, marginBottom: 16 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  infoText: { fontFamily: 'Sora_400Regular', fontSize: 15 },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  statItem: { alignItems: 'center', flex: 1 },
  statValue: { fontFamily: 'Sora_800ExtraBold', fontSize: 24 },
  statLabel: { fontFamily: 'Sora_300Light', fontSize: 12, marginTop: 4 },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148,163,184,0.15)',
  },
  preferenceText: { fontFamily: 'Sora_400Regular', fontSize: 15, flex: 1 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
    borderWidth: 1,
    borderRadius: 16,
    marginTop: 20,
  },
  logoutText: { fontFamily: 'Sora_600SemiBold', fontSize: 16 },
});