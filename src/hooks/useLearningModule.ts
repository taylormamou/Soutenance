// hooks/useLearningModule.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from 'src/features/auth/useauth';
import { Lesson, UserProgress, Achievement, DailyStreak } from 'src/features/learning/types';

export function useLearningModule() {
  const { user } = useAuth();
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [userProgress, setUserProgress] = useState<UserProgress[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [streak, setStreak] = useState<DailyStreak | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Charger toutes les données
  const loadAllData = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError(null);

      // Charger les leçons
      const { data: lessonsData, error: lessonsError } = await supabase
        .from('lessons')
        .select('*')
        .order('order_number', { ascending: true });

      if (lessonsError) throw lessonsError;

      // Charger la progression
      const { data: progressData, error: progressError } = await supabase
        .from('user_progress')
        .select('*')
        .eq('user_id', user.id);

      if (progressError) throw progressError;

      // Charger les achievements
      const { data: achievementsData, error: achievementsError } = await supabase
        .from('achievements')
        .select('*')
        .order('unlocked_at', { ascending: false });

      if (achievementsError) throw achievementsError;

      // Charger le streak
      const { data: streakData, error: streakError } = await supabase
        .from('daily_streaks')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (streakError && streakError.code !== 'PGRST116') throw streakError;

      setLessons(lessonsData || []);
      setUserProgress(progressData || []);
      setAchievements(achievementsData || []);
      setStreak(streakData || null);

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Compléter une leçon
  const completeLesson = useCallback(async (lessonId: string) => {
    if (!user) {
      setError('Utilisateur non connecté');
      return null;
    }

    try {
      setError(null);
      
      const { data, error } = await supabase.functions.invoke('complete-lesson', {
        body: { lessonId }
      });

      if (error) throw error;

      // Recharger les données après mise à jour
      await loadAllData();

      return data;

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la complétion');
      return null;
    }
  }, [user, loadAllData]);

  // Obtenir l'URL de la vidéo
  const getVideoUrl = useCallback(async (lessonId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('get-lesson-video-url', {
        body: { lessonId }
      });

      if (error) throw error;
      return data.url;

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de chargement vidéo');
      return null;
    }
  }, []);

  // Calculer la progression globale
  const getGlobalProgress = useCallback(() => {
    if (!lessons.length || !userProgress.length) return 0;
    return (userProgress.length / lessons.length) * 100;
  }, [lessons, userProgress]);

  // Vérifier si une leçon est débloquée
  const isLessonUnlocked = useCallback((lessonId: string) => {
    const lesson = lessons.find(l => l.id === lessonId);
    if (!lesson) return false;
    
    // Première leçon toujours débloquée
    if (lesson.order_number === 1) return true;

    // Vérifier si la leçon précédente est complétée
    const previousLesson = lessons.find(l => l.order_number === lesson.order_number - 1);
    if (!previousLesson) return false;

    const previousProgress = userProgress.find(p => p.lesson_id === previousLesson.id);
    return previousProgress?.completed_at !== null;
  }, [lessons, userProgress]);

  // Récupérer les stats quotidiennes
  const getDailyStats = useCallback(async () => {
    if (!user) return null;

    try {
      const today = new Date().toISOString().split('T')[0];
      const { data, error } = await supabase
        .from('user_progress')
        .select('completed_at')
        .eq('user_id', user.id)
        .gte('completed_at', today)
        .not('completed_at', 'is', null);

      if (error) throw error;
      
      return {
        todayCount: data?.length || 0,
        streak: streak?.current_streak || 0
      };

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur stats');
      return null;
    }
  }, [user, streak]);

  return {
    lessons,
    userProgress,
    achievements,
    streak,
    loading,
    error,
    completeLesson,
    getVideoUrl,
    getGlobalProgress,
    isLessonUnlocked,
    getDailyStats,
    refresh: loadAllData
  };
}