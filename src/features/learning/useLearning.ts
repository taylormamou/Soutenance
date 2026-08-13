// src/features/learning/useLearning.ts
import { useState, useEffect, useCallback } from 'react';
import { supabase } from 'src/lib/supabase';
import { useAuth } from 'src/features/auth/authprovider';
import { Lesson, Category, LearningProgress, LearningContextType, UserLevel } from './types';

export const useLearning = (): LearningContextType => {
  const { user } = useAuth();

  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState<LearningProgress>({
    currentLevel: 'debutant',
    totalXP: 0,
    streak: 0,
    completedLessons: [],
    lastActivityDate: new Date().toISOString(),
  });

  // ── Leçons ──────────────────────────────────────────────────
  const fetchLessons = useCallback(async () => {
    const { data, error } = await supabase
      .from('lessons')
      .select('*')
      .eq('is_active', true)
      .order('ordre');
    if (error) { console.error('[Learning] leçons:', error.message); return; }

    setLessons((data ?? []).map((r: any) => ({
      id:          r.id,
      title:       r.title,
      description: r.description ?? '',
      category:    r.category,
      level:       r.level,
      videoUrl:    r.video_url ?? '',
      signe:       r.signe,
      traduction:  r.traduction,
      duration:    r.duration,
      xpReward:    r.xp_reward,
      difficulty:  r.difficulty,
    })));
  }, []);

  // ── Catégories ───────────────────────────────────────────────
  const fetchCategories = useCallback(async () => {
    const { data, error } = await supabase
      .from('learning_categories')
      .select('*')
      .eq('is_active', true)
      .order('ordre');
    if (error) { console.error('[Learning] catégories:', error.message); return; }

    setCategories((data ?? []).map((r: any) => ({
      id:          r.id,
      title:       r.title,
      emoji:       r.emoji,
      description: r.description ?? '',
      color:       r.color,
      level:       r.level,
      lessonCount: 0,
    })));
  }, []);

  // ── Progression utilisateur ──────────────────────────────────
  const fetchProgress = useCallback(async () => {
    if (!user?.id) return;

    let { data: prog, error } = await supabase
      .from('user_learning_progress')
      .select('*')
      .eq('user_id', user.id)
      .single();

    // Créer si inexistant
    if (error?.code === 'PGRST116') {
      const { data: created, error: e2 } = await supabase
        .from('user_learning_progress')
        .insert({ user_id: user.id })
        .select()
        .single();
      if (e2) { console.error('[Learning] création progression:', e2.message); return; }
      prog = created;
    } else if (error) {
      console.error('[Learning] progression:', error.message); return;
    }

    const { data: completed } = await supabase
      .from('completed_lessons')
      .select('lesson_id')
      .eq('user_id', user.id);

    setProgress({
      currentLevel:     prog.current_level as UserLevel,
      totalXP:          prog.total_xp,
      streak:           prog.streak,
      completedLessons: (completed ?? []).map((r: any) => r.lesson_id),
      lastActivityDate: prog.last_activity_date,
    });
  }, [user?.id]);

  // ── Init ────────────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([fetchLessons(), fetchCategories()]);
      await fetchProgress();
      setLoading(false);
    };
    init();
  }, [fetchLessons, fetchCategories, fetchProgress]);

  // ── Sync lessonCount dans catégories ────────────────────────
  useEffect(() => {
    if (!lessons.length || !categories.length) return;
    setCategories(prev =>
      prev.map(cat => ({
        ...cat,
        lessonCount: lessons.filter(l => l.category === cat.id).length,
      }))
    );
  }, [lessons]);

  // ── Compléter une leçon ─────────────────────────────────────
  const completeLesson = useCallback(async (lessonId: string) => {
    if (!user?.id || progress.completedLessons.includes(lessonId)) return;

    const lesson = lessons.find(l => l.id === lessonId);
    if (!lesson) return;

    // 1. Insérer dans completed_lessons (ignore doublon)
    const { error: insErr } = await supabase
      .from('completed_lessons')
      .insert({ user_id: user.id, lesson_id: lessonId, xp_earned: lesson.xpReward });
    if (insErr && insErr.code !== '23505') {
      console.error('[Learning] insert completed:', insErr.message); return;
    }

    // 2. Calculer nouveau état
    const newXP = progress.totalXP + lesson.xpReward;
    const newLevel: UserLevel = newXP >= 500 ? 'expert' : newXP >= 150 ? 'intermediaire' : 'debutant';

    const today = new Date().toISOString().split('T')[0];
    const lastDate = progress.lastActivityDate?.split('T')[0] ?? '';
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const newStreak = lastDate === yesterday ? progress.streak + 1
                    : lastDate === today     ? progress.streak
                    : 1;

    // 3. Mettre à jour user_learning_progress
    await supabase
      .from('user_learning_progress')
      .update({ total_xp: newXP, current_level: newLevel, streak: newStreak, last_activity_date: today })
      .eq('user_id', user.id);

    // 4. Synchroniser le profil principal (XP, streak, niveau)
    await supabase
      .from('profiles')
      .update({ xp: newXP, streak: newStreak, niveauLSF: newLevel })
      .eq('id', user.id);

    // 5. Mise à jour locale immédiate
    setProgress(prev => ({
      ...prev,
      totalXP:          newXP,
      currentLevel:     newLevel,
      streak:           newStreak,
      completedLessons: [...prev.completedLessons, lessonId],
      lastActivityDate: today,
    }));
  }, [user?.id, lessons, progress]);

  const getLessonsByCategory = useCallback(
    (categoryId: string) => lessons.filter(l => l.category === categoryId),
    [lessons]
  );

  const getLessonsByLevel = useCallback(
    (level: UserLevel) => lessons.filter(l => l.level === level),
    [lessons]
  );

  return { lessons, categories, progress, loading, completeLesson, getLessonsByCategory, getLessonsByLevel };
};