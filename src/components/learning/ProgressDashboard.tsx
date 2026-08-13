// components/learning/ProgressDashboard.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearProgress } from 'src/components/ui/LinearProgress';
import { useLearningModule } from '../../hooks/useLearningModule';

export function ProgressDashboard() {
  const {
    getGlobalProgress,
    achievements,
    streak,
    getDailyStats,
    loading
  } = useLearningModule();

  const [dailyStats, setDailyStats] = React.useState<{ todayCount: number; streak: number } | null>(null);

  React.useEffect(() => {
    const fetchStats = async () => {
      const stats = await getDailyStats();
      setDailyStats(stats);
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <View style={styles.container}>
        <Text>Chargement...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Progression</Text>
        <TouchableOpacity style={styles.achievementBadge}>
          <Text style={styles.badgeText}>🏆 {achievements.length}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.progressSection}>
        <LinearProgress 
          value={getGlobalProgress()} 
          label="Progression globale"
        />
        <Text style={styles.progressText}>
          {Math.round(getGlobalProgress())}% complété
        </Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{dailyStats?.todayCount || 0}</Text>
          <Text style={styles.statLabel}>Leçons aujourd'hui</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{dailyStats?.streak || 0}</Text>
          <Text style={styles.statLabel}>🔥 Streak</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{achievements.length}</Text>
          <Text style={styles.statLabel}>Trophées</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    marginVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  achievementBadge: {
    backgroundColor: '#f0c000',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  progressSection: {
    marginBottom: 20,
  },
  progressText: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
  },
  statCard: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
});