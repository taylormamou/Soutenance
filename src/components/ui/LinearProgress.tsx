// components/ui/LinearProgress.tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface LinearProgressProps {
  value: number; // 0 à 100
  label?: string;
  color?: string;
  backgroundColor?: string;
  height?: number;
  showPercentage?: boolean;
  animated?: boolean;
}

export function LinearProgress({
  value,
  label,
  color = '#6366F1',
  backgroundColor = '#E5E7EB',
  height = 8,
  showPercentage = true,
  animated = true,
}: LinearProgressProps) {
  // S'assurer que la valeur est entre 0 et 100
  const clampedValue = Math.min(Math.max(value, 0), 100);

  return (
    <View style={styles.container}>
      {label && (
        <View style={styles.labelContainer}>
          <Text style={styles.label}>{label}</Text>
          {showPercentage && (
            <Text style={styles.percentage}>{Math.round(clampedValue)}%</Text>
          )}
        </View>
      )}
      
      <View
        style={[
          styles.track,
          {
            backgroundColor,
            height,
          },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${clampedValue}%`,
              backgroundColor: color,
              height,
              borderRadius: height / 2,
            },
            animated && styles.animatedFill,
          ]}
        />
      </View>
    </View>
  );
}

// Version avec animation pour React Native (si vous utilisez react-native-reanimated)
// Pour une version plus avancée avec animations
export function AnimatedLinearProgress({
  value,
  label,
  color = '#6366F1',
  backgroundColor = '#E5E7EB',
  height = 8,
  showPercentage = true,
}: LinearProgressProps) {
  // Si vous voulez utiliser react-native-reanimated
  // Décommentez cette partie et installez react-native-reanimated
  
  /*
  const animatedWidth = useSharedValue(0);
  
  useEffect(() => {
    animatedWidth.value = withSpring(Math.min(Math.max(value, 0), 100), {
      damping: 15,
      stiffness: 100,
    });
  }, [value]);
  
  const widthStyle = useAnimatedStyle(() => ({
    width: `${animatedWidth.value}%`,
  }));
  */
  
  // Version simplifiée sans animation (utilise LinearProgress standard)
  return (
    <LinearProgress
      value={value}
      label={label}
      color={color}
      backgroundColor={backgroundColor}
      height={height}
      showPercentage={showPercentage}
      animated={false}
    />
  );
}

// Version avec des couleurs prédéfinies pour différents états
export function StatusLinearProgress({
  value,
  label,
  status = 'default',
}: {
  value: number;
  label?: string;
  status?: 'default' | 'success' | 'warning' | 'error' | 'info';
}) {
  const colors = {
    default: '#6366F1',
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
    info: '#3B82F6',
  };

  return (
    <LinearProgress
      value={value}
      label={label}
      color={colors[status]}
    />
  );
}

// Version avec icône pour les leçons
export function LessonProgress({
  completed,
  total,
  label = 'Progression',
}: {
  completed: number;
  total: number;
  label?: string;
}) {
  const percentage = total > 0 ? (completed / total) * 100 : 0;

  return (
    <View style={styles.lessonProgressContainer}>
      <LinearProgress
        value={percentage}
        label={label}
        color="#6366F1"
        showPercentage
      />
      <Text style={styles.lessonProgressText}>
        {completed} / {total} leçons
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  labelContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  percentage: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  track: {
    width: '100%',
    borderRadius: 4,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: 4,
  },
  animatedFill: {
    // Les animations sont gérées par React Native Reanimated si utilisé
  },
  lessonProgressContainer: {
    marginTop: 8,
  },
  lessonProgressText: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
});