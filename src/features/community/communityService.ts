// src/features/community/communityService.ts
import { supabase } from 'src/lib/supabase';
import { CommunityMessage, CommunityMember, SendMessagePayload } from './types';

export const communityService = {
  // ── Messages ──────────────────────────────────────────────────────────────
  async getMessages(limit = 50): Promise<CommunityMessage[]> {
    const { data, error } = await supabase
      .from('community_messages')
      .select(`
        *,
        author:profiles!author_id (
          id, prenom, nom, avatar_url
        )
      `)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) throw error;
    return data as CommunityMessage[];
  },

  async sendMessage(payload: SendMessagePayload, userId: string): Promise<CommunityMessage> {
    const { data, error } = await supabase
      .from('community_messages')
      .insert({
        author_id: userId,
        content: payload.content,
        type: payload.type ?? 'text',
        image_url: payload.image_url ?? null,
        audio_url: payload.audio_url ?? null,
        audio_duration: payload.audio_duration ?? null,
      })
      .select(`
        *,
        author:profiles!author_id (
          id, prenom, nom, avatar_url
        )
      `)
      .single();

    if (error) throw error;
    return data as CommunityMessage;
  },

  async deleteMessage(messageId: string): Promise<void> {
    const { error } = await supabase
      .from('community_messages')
      .delete()
      .eq('id', messageId);

    if (error) throw error;
  },

  // ── Membres ───────────────────────────────────────────────────────────────
  async getMembers(): Promise<CommunityMember[]> {
    const { data, error } = await supabase
      .from('community_members')
      .select(`
        *,
        profile:profiles!user_id (
          id, prenom, nom, avatar_url
        )
      `)
      .order('joined_at', { ascending: true });

    if (error) throw error;
    return data as CommunityMember[];
  },

  async joinCommunity(userId: string): Promise<void> {
    // 1. Déjà membre ?
    const { data: existing, error: selectError } = await supabase
      .from('community_members')
      .select('id, role')
      .eq('user_id', userId)
      .maybeSingle();
  
    if (selectError) throw selectError;
  
    if (existing) {
      // Déjà membre → on met à jour SEULEMENT online / last_seen
      // → on ne touche JAMAIS au rôle
      const { error } = await supabase
        .from('community_members')
        .update({
          is_online: true,
          last_seen: new Date().toISOString(),
        })
        .eq('user_id', userId);
  
      if (error) throw error;
      return;
    }
  
    // 2. Nouveau membre → role member par défaut
    const { error } = await supabase
      .from('community_members')
      .insert({
        user_id: userId,
        role: 'member',
        is_online: true,
        last_seen: new Date().toISOString(),
      });
  
    if (error) throw error;
  },

  async setOnlineStatus(userId: string, isOnline: boolean): Promise<void> {
    const { error } = await supabase
      .from('community_members')
      .update({
        is_online: isOnline,
        last_seen: new Date().toISOString(),
      })
      .eq('user_id', userId);

    if (error) throw error;
  },

  async updateMemberRole(userId: string, role: 'admin' | 'member'): Promise<void> {
    const { error } = await supabase
      .from('community_members')
      .update({ role })
      .eq('user_id', userId);

    if (error) throw error;
  },

  async removeMember(userId: string): Promise<void> {
    const { error } = await supabase
      .from('community_members')
      .delete()
      .eq('user_id', userId);

    if (error) throw error;
  },

  // ── Realtime ──────────────────────────────────────────────────────────────
  subscribeToMessages(callback: (message: CommunityMessage) => void) {
    return supabase
      .channel('community_messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'community_messages' },
        async (payload) => {
          // On récupère le message complet avec l'auteur
          const { data } = await supabase
            .from('community_messages')
            .select(`
              *,
              author:profiles!author_id (
                id, prenom, nom, avatar_url
              )
            `)
            .eq('id', payload.new.id)
            .single();

          if (data) callback(data as CommunityMessage);
        }
      )
      .subscribe();
  },

  // À ajouter dans communityService.ts

  async uploadCommunityImage(uri: string, userId: string): Promise<string> {
    // 1. Récupérer le fichier en ArrayBuffer (compatible React Native)
    const response = await fetch(uri);
    const arrayBuffer = await response.arrayBuffer();
  
    // 2. Extension + nom de fichier
    const ext = (uri.split('.').pop() || 'jpg').split('?')[0].toLowerCase();
    const contentType = ext === 'png' ? 'image/png' : 'image/jpeg';
    const fileName = `${userId}/${Date.now()}.${ext === 'jpg' ? 'jpg' : ext}`;
  
    // 3. Upload vers Supabase Storage
    const { error } = await supabase.storage
      .from('community-media')
      .upload(fileName, arrayBuffer, {
        contentType,
        upsert: true,
      });
  
    if (error) throw error;
  
    // 4. URL publique
    const { data } = supabase.storage.from('community-media').getPublicUrl(fileName);
    return data.publicUrl;
  },

  
  async uploadCommunityAudio(uri: string, userId: string): Promise<string> {
    const response = await fetch(uri);
    const blob = await response.blob();
    const fileName = `${userId}/audio-${Date.now()}.m4a`;
  
    const { error } = await supabase.storage
      .from('community-media')
      .upload(fileName, blob, {
        contentType: 'audio/m4a',
        upsert: true,
      });
  
    if (error) throw error;
  
    const { data } = supabase.storage.from('community-media').getPublicUrl(fileName);
    return data.publicUrl;
  },
};

