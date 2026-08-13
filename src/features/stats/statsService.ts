// src/features/stats/statsService.ts
import { supabase } from 'src/lib/supabase';

export type UserStats = {
  detections: number;
  translations: number;
  xp: number;
};

export const statsService = {
  async getUserStats(userId: string): Promise<UserStats> {
    const { data, error } = await supabase
      .from('profiles')
      .select('detections_count, translations_count, xp')
      .eq('id', userId)
      .single();

    if (error) throw error;

    return {
      detections: data?.detections_count ?? 0,
      translations: data?.translations_count ?? 0,
      xp: data?.xp ?? 0,
    };
  },

  async incrementDetection(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('detections_count, xp')
      .eq('id', userId)
      .single();

    await supabase
      .from('profiles')
      .update({
        detections_count: (data?.detections_count ?? 0) + 1,
        xp: (data?.xp ?? 0) + 10, // +10 XP par détection
      })
      .eq('id', userId);
  },

  async incrementTranslation(userId: string) {
    const { data } = await supabase
      .from('profiles')
      .select('translations_count, xp')
      .eq('id', userId)
      .single();

    await supabase
      .from('profiles')
      .update({
        translations_count: (data?.translations_count ?? 0) + 1,
        xp: (data?.xp ?? 0) + 15, // +15 XP par traduction
      })
      .eq('id', userId);
  },
};