// components/learning/LessonList.tsx
import React from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { useLearningModule } from '../../hooks/useLearningModule';
import { LessonCard } from 'src/components/learning/LessonCard';

export function LessonList({ onSelectLesson }: { onSelectLesson: (lessonId: string) => void }) {
  const { lessons, loading, isLessonUnlocked } = useLearningModule();

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Chargement des leçons...</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={lessons}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => (
        <LessonCard
          lesson={item}
          isUnlocked={isLessonUnlocked(item.id)}
          onPress={() => isLessonUnlocked(item.id) && onSelectLesson(item.id)}
        />
      )}
      contentContainerStyle={styles.list}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    padding: 16,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});