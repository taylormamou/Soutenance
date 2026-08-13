// src/features/community/types.ts
export type MessageType = 'text' | 'sticker' | 'image' | 'audio';
export type MemberRole = 'admin' | 'member';

export interface CommunityMessage {
  id: string;
  author_id: string;
  content: string;
  type: MessageType;
  image_url?: string | null;
  audio_url?: string | null;
  audio_duration?: number | null;
  created_at: string;
  // Jointure avec profiles
  author?: {
    id: string;
    prenom: string;
    nom: string;
    avatar_url?: string | null;
  };
}

export interface CommunityMember {
  id: string;
  user_id: string;
  role: MemberRole;
  joined_at: string;
  is_online: boolean;
  last_seen: string;
  // Jointure avec profiles
  profile?: {
    id: string;
    prenom: string;
    nom: string;
    avatar_url?: string | null;
  };
}

export interface SendMessagePayload {
  content: string;
  type?: MessageType;
  image_url?: string;
  audio_url?: string;
  audio_duration?: number;
}