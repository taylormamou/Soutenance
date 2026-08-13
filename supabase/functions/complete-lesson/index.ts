// supabase/functions/complete-lesson/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// ============================================
// TYPES
// ============================================

interface RequestBody {
  lessonId: string
}

interface Lesson {
  id: string
  order_number: number
  title: string
}

interface UserProgress {
  id: string
  user_id: string
  lesson_id: string
  completed_at: string | null
  last_watched_at: string | null
  watch_duration: number
  attempts_count: number
  created_at: string
  updated_at: string
}

interface DailyStreak {
  id: string
  user_id: string
  current_streak: number
  longest_streak: number
  last_activity_date: string | null
  updated_at: string
  created_at: string
}

interface Achievement {
  id: string
  user_id: string
  type: 'first_lesson' | 'streak_7' | 'streak_30' | 'mastery' | 'speed' | 'explorer'
  unlocked_at: string
  metadata: Record<string, any>
  created_at: string
}

interface CompleteLessonResponse {
  success: boolean
  progress: UserProgress
  streak: DailyStreak | null
  achievements: Achievement[]
}

// ============================================
// FONCTION PRINCIPALE
// ============================================

serve(async (req) => {
  try {
    // 1. Vérifier l'authentification
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Non autorisé' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: authHeader },
        },
      }
    )

    // 2. Récupérer l'utilisateur
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser()
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Utilisateur non trouvé' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 3. Valider le body
    const body = await req.json() as RequestBody
    const { lessonId } = body

    if (!lessonId) {
      return new Response(
        JSON.stringify({ error: 'ID de leçon manquant' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 4. Vérifier que la leçon existe
    const { data: lesson, error: lessonError } = await supabaseClient
      .from('lessons')
      .select('id, order_number, title')
      .eq('id', lessonId)
      .single()

    if (lessonError || !lesson) {
      return new Response(
        JSON.stringify({ error: 'Leçon non trouvée' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      )
    }

    // 5. Vérifier que la leçon précédente est complétée (sauf pour la première)
    if (lesson.order_number > 1) {
      const { data: previousLesson } = await supabaseClient
        .from('lessons')
        .select('id')
        .eq('order_number', lesson.order_number - 1)
        .single()

      if (previousLesson) {
        const { data: previousProgress } = await supabaseClient
          .from('user_progress')
          .select('completed_at')
          .eq('user_id', user.id)
          .eq('lesson_id', previousLesson.id)
          .not('completed_at', 'is', null)
          .single()

        if (!previousProgress) {
          return new Response(
            JSON.stringify({ error: 'La leçon précédente doit être complétée' }),
            { status: 403, headers: { 'Content-Type': 'application/json' } }
          )
        }
      }
    }

    // 6. Mettre à jour ou insérer la progression
    const now = new Date().toISOString()
    const { data: progress, error: progressError } = await supabaseClient
      .from('user_progress')
      .upsert({
        user_id: user.id,
        lesson_id: lessonId,
        completed_at: now,
        last_watched_at: now,
        updated_at: now
      }, {
        onConflict: 'user_id, lesson_id'
      })
      .select()
      .single()

    if (progressError || !progress) {
      throw new Error(progressError?.message || 'Erreur lors de la mise à jour de la progression')
    }

    // 7. Mettre à jour le streak
    const today = new Date().toISOString().split('T')[0]
    const { data: existingStreak, error: streakError } = await supabaseClient
      .from('daily_streaks')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (streakError && streakError.code !== 'PGRST116') {
      console.error('Erreur streak:', streakError)
    }

    let updatedStreak: DailyStreak | null = null
    if (existingStreak) {
      const lastDate = existingStreak.last_activity_date 
        ? new Date(existingStreak.last_activity_date).toISOString().split('T')[0] 
        : null
      
      let newStreak = existingStreak.current_streak

      if (lastDate === today) {
        // Déjà actif aujourd'hui
        newStreak = existingStreak.current_streak
      } else if (lastDate && new Date(lastDate).getTime() === new Date(today).getTime() - 86400000) {
        // Continué hier
        newStreak = existingStreak.current_streak + 1
      } else {
        // Nouveau streak
        newStreak = 1
      }

      const { data: updated, error: updateError } = await supabaseClient
        .from('daily_streaks')
        .update({
          current_streak: newStreak,
          longest_streak: Math.max(newStreak, existingStreak.longest_streak),
          last_activity_date: today,
          updated_at: now
        })
        .eq('user_id', user.id)
        .select()
        .single()

      if (!updateError && updated) {
        updatedStreak = updated as DailyStreak
      }
    }

    // 8. Vérifier les achievements
    const unlockedAchievements: Achievement[] = []

    // Compter les leçons complétées
    const { count: completedCount, error: countError } = await supabaseClient
      .from('user_progress')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .not('completed_at', 'is', null)

    if (countError) {
      console.error('Erreur comptage:', countError)
    }

    // Achievement: First lesson
    if (completedCount === 1) {
      const { data: firstAchievement, error: firstError } = await supabaseClient
        .from('achievements')
        .insert({
          user_id: user.id,
          type: 'first_lesson',
          metadata: { lesson_id: lessonId, lesson_title: lesson.title }
        })
        .select()
        .single()

      if (!firstError && firstAchievement) {
        unlockedAchievements.push(firstAchievement as Achievement)
      }
    }

    // Achievement: Streak 7 jours
    if (updatedStreak && updatedStreak.current_streak >= 7) {
      // Vérifier si déjà débloqué
      const { data: existing } = await supabaseClient
        .from('achievements')
        .select('id')
        .eq('user_id', user.id)
        .eq('type', 'streak_7')
        .single()

      if (!existing) {
        const { data: streakAchievement, error: streakError } = await supabaseClient
          .from('achievements')
          .insert({
            user_id: user.id,
            type: 'streak_7',
            metadata: { streak_days: updatedStreak.current_streak }
          })
          .select()
          .single()

        if (!streakError && streakAchievement) {
          unlockedAchievements.push(streakAchievement as Achievement)
        }
      }
    }

    // Achievement: Streak 30 jours
    if (updatedStreak && updatedStreak.current_streak >= 30) {
      const { data: existing } = await supabaseClient
        .from('achievements')
        .select('id')
        .eq('user_id', user.id)
        .eq('type', 'streak_30')
        .single()

      if (!existing) {
        const { data: streakAchievement, error: streakError } = await supabaseClient
          .from('achievements')
          .insert({
            user_id: user.id,
            type: 'streak_30',
            metadata: { streak_days: updatedStreak.current_streak }
          })
          .select()
          .single()

        if (!streakError && streakAchievement) {
          unlockedAchievements.push(streakAchievement as Achievement)
        }
      }
    }

    // Achievement: Mastery (10 leçons)
    if (completedCount && completedCount >= 10) {
      const { data: existing } = await supabaseClient
        .from('achievements')
        .select('id')
        .eq('user_id', user.id)
        .eq('type', 'mastery')
        .single()

      if (!existing) {
        const { data: masteryAchievement, error: masteryError } = await supabaseClient
          .from('achievements')
          .insert({
            user_id: user.id,
            type: 'mastery',
            metadata: { lessons_completed: completedCount }
          })
          .select()
          .single()

        if (!masteryError && masteryAchievement) {
          unlockedAchievements.push(masteryAchievement as Achievement)
        }
      }
    }

    // 9. Retourner la réponse
    const response: CompleteLessonResponse = {
      success: true,
      progress: progress as UserProgress,
      streak: updatedStreak,
      achievements: unlockedAchievements
    }

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { 
          'Content-Type': 'application/json' 
        } 
      }
    )

  } catch (error) {
    console.error('Erreur:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Erreur serveur', 
        details: error instanceof Error ? error.message : 'Erreur inconnue'
      }),
      { 
        status: 500, 
        headers: { 
          'Content-Type': 'application/json' 
        } 
      }
    )
  }
})