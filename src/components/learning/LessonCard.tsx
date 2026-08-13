// components/learning/LessonCard.tsx
import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { Lesson } from 'src/features/learning/types';

interface LessonCardProps {
  lesson: Lesson;
  isUnlocked: boolean;
  onPress: () => void;
}

const { width } = Dimensions.get('window');

export function LessonCard({ lesson, isUnlocked, onPress }: LessonCardProps) {
  // Calculer la durée en minutes
  const durationMinutes = Math.floor(lesson.duration_seconds / 60);
  const durationSeconds = lesson.duration_seconds % 60;

  // Icône de difficulté
  const getDifficultyIcon = () => {
    switch (lesson.difficulty) {
      case 'debutant':
        return '🟢';
      case 'intermediaire':
        return '🟡';
      case 'avance':
        return '🔴';
      default:
        return '🟢';
    }
  };

  // Texte de difficulté
  const getDifficultyLabel = () => {
    switch (lesson.difficulty) {
      case 'debutant':
        return 'Débutant';
      case 'intermediaire':
        return 'Intermédiaire';
      case 'avance':
        return 'Avancé';
      default:
        return 'Débutant';
    }
  };

  return (
    <TouchableOpacity
      style={[
        styles.container,
        !isUnlocked && styles.containerLocked,
      ]}
      onPress={onPress}
      activeOpacity={isUnlocked ? 0.7 : 1}
      disabled={!isUnlocked}
    >
      {/* Miniature */}
      <View style={styles.thumbnailContainer}>
        {lesson.thumbnail_url ? (
          <Image
            source={{ uri: lesson.thumbnail_url }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.thumbnailPlaceholder}>
            <Text style={styles.placeholderText}>📹</Text>
          </View>
        )}
        
        {/* Badge de verrouillage */}
        {!isUnlocked && (
          <View style={styles.lockOverlay}>
            <Text style={styles.lockIcon}>🔒</Text>
          </View>
        )}
        
        {/* Badge de durée */}
        <View style={styles.durationBadge}>
          <Text style={styles.durationText}>
            {durationMinutes}:{durationSeconds.toString().padStart(2, '0')}
          </Text>
        </View>
        
        {/* Badge de numéro de leçon */}
        <View style={styles.lessonNumberBadge}>
          <Text style={styles.lessonNumberText}>
            {lesson.order_number}
          </Text>
        </View>
      </View>

      {/* Informations */}
      <View style={styles.infoContainer}>
        <View style={styles.headerRow}>
          <Text style={styles.title} numberOfLines={2}>
            {lesson.title}
          </Text>
          {isUnlocked && (
            <Text style={styles.unlockedIcon}>✅</Text>
          )}
        </View>

        <Text style={styles.description} numberOfLines={2}>
          {lesson.description}
        </Text>

        <View style={styles.tagsContainer}>
          <View style={[styles.tag, styles.difficultyTag]}>
            <Text style={styles.tagText}>
              {getDifficultyIcon()} {getDifficultyLabel()}
            </Text>
          </View>
          
          {lesson.category && (
            <View style={[styles.tag, styles.categoryTag]}>
              <Text style={styles.tagText}>
                📚 {lesson.category}
              </Text>
            </View>
          )}
          
          {lesson.vocabulary_words && lesson.vocabulary_words.length > 0 && (
            <View style={[styles.tag, styles.vocabularyTag]}>
              <Text style={styles.tagText}>
                🗣️ {lesson.vocabulary_words.length} mots
              </Text>
            </View>
          )}
        </View>

        {/* Barre de progression si la leçon est complétée */}
        {isUnlocked && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={styles.progressFill} />
            </View>
            <Text style={styles.progressText}>Non commencée</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  containerLocked: {
    opacity: 0.7,
  },
  thumbnailContainer: {
    position: 'relative',
    width: '100%',
    height: 200,
    backgroundColor: '#F3F4F6',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailPlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
  },
  placeholderText: {
    fontSize: 48,
  },
  lockOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockIcon: {
    fontSize: 48,
  },
  durationBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  durationText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  lessonNumberBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#6366F1',
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lessonNumberText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  infoContainer: {
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginRight: 8,
  },
  unlockedIcon: {
    fontSize: 18,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
    marginBottom: 4,
  },
  difficultyTag: {
    backgroundColor: '#EEF2FF',
  },
  categoryTag: {
    backgroundColor: '#F3E8FF',
  },
  vocabularyTag: {
    backgroundColor: '#ECFDF5',
  },
  tagText: {
    fontSize: 12,
    color: '#4B5563',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressBar: {
    flex: 1,
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    width: '0%',
    height: '100%',
    backgroundColor: '#6366F1',
  },
  progressText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});