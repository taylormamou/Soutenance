// src/features/learning/useLearning.ts
import { useState, useEffect } from 'react';
import { Lesson, Category, LearningProgress, LearningContextType,UserLevel } from './types';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@MiroirIA:learningProgress';

const initialCategories: Category[] = [
  { id: 'alphabet', title: 'Alphabet', emoji: '🔠', description: 'Les bases de la LSF', lessonCount: 26, color: '#3B82F6', level: 'debutant' },
  { id: 'nombres', title: 'Nombres & Comptage', emoji: '🔢', description: 'Compter en langue des signes', lessonCount: 30, color: '#8B5CF6', level: 'debutant' },
  { id: 'salutations', title: 'Salutations', emoji: '👋', description: 'Bonjour, Au revoir...', lessonCount: 15, color: '#10B981', level: 'debutant' },
  { id: 'famille', title: 'Famille & Relations', emoji: '👨‍👩‍👧', description: 'Mère, Père, Frère...', lessonCount: 20, color: '#F59E0B', level: 'intermediaire' },
];

const initialLessons: Lesson[] = [
  // Alphabet
  { id: 'a1', title: 'Lettre A', category: 'alphabet', level: 'debutant', videoUrl: '', signe: 'A', traduction: 'Lettre A', duration: 8, xpReward: 10, difficulty: 1 },
  { id: 'b1', title: 'Lettre B', category: 'alphabet', level: 'debutant', videoUrl: '', signe: 'B', traduction: 'Lettre B', duration: 8, xpReward: 10, difficulty: 1 },
  // Ajoute d'autres leçons selon tes besoins
];

export const useLearning = (): LearningContextType => {
  const [progress, setProgress] = useState<LearningProgress>({
    currentLevel: 'debutant',
    totalXP: 0,
    streak: 0,
    completedLessons: [],
    lastActivityDate: new Date().toISOString(),
  });

  const [lessons] = useState<Lesson[]>(initialLessons);
  const [categories] = useState<Category[]>(initialCategories);

  // Charger la progression depuis AsyncStorage
  useEffect(() => {
    const loadProgress = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          setProgress(JSON.parse(saved));
        }
      } catch (error) {
        console.log('Erreur chargement progression apprentissage', error);
      }
    };
    loadProgress();
  }, []);

  // Sauvegarder la progression
  const saveProgress = async (newProgress: LearningProgress) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newProgress));
      setProgress(newProgress);
    } catch (error) {
      console.log('Erreur sauvegarde progression', error);
    }
  };

  const completeLesson = async (lessonId: string) => {
    if (progress.completedLessons.includes(lessonId)) return;

    const lesson = lessons.find(l => l.id === lessonId);
    if (!lesson) return;

    const newProgress: LearningProgress = {
      ...progress,
      completedLessons: [...progress.completedLessons, lessonId],
      totalXP: progress.totalXP + lesson.xpReward,
      lastActivityDate: new Date().toISOString(),
    };

    // Mise à jour du niveau selon XP
    if (newProgress.totalXP >= 500) newProgress.currentLevel = 'expert';
    else if (newProgress.totalXP >= 150) newProgress.currentLevel = 'intermediaire';

    await saveProgress(newProgress);
  };

  const getLessonsByCategory = (categoryId: string) => {
    return lessons.filter(lesson => lesson.category === categoryId);
  };

  const getLessonsByLevel = (level: UserLevel) => {
    return lessons.filter(lesson => lesson.level === level);
  };

  return {
    lessons,
    categories,
    progress,
    completeLesson,
    getLessonsByCategory,
    getLessonsByLevel,
  };
};