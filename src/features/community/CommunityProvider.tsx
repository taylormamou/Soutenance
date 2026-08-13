// src/features/community/CommunityProvider.tsx
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { communityService } from './communityService';
import { CommunityMessage, CommunityMember, SendMessagePayload } from './types';
import { useAuth } from 'src/features/auth/authprovider';

interface CommunityContextType {
  messages: CommunityMessage[];
  members: CommunityMember[];
  loading: boolean;
  onlineCount: number;
  isAdmin: boolean;
  sendMessage: (payload: SendMessagePayload) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;
  refreshMembers: () => Promise<void>;
  updateMemberRole: (userId: string, role: 'admin' | 'member') => Promise<void>;
  removeMember: (userId: string) => Promise<void>;
}

const CommunityContext = createContext<CommunityContextType | undefined>(undefined);

export function CommunityProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<CommunityMessage[]>([]);
  const [members, setMembers] = useState<CommunityMember[]>([]);
  const [loading, setLoading] = useState(true);

  const onlineCount = members.filter(m => m.is_online).length;
  const isAdmin = members.some(m => m.user_id === user?.id && m.role === 'admin');

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      // Rejoindre automatiquement la communauté
      await communityService.joinCommunity(user.id);
      await communityService.setOnlineStatus(user.id, true);

      const [msgs, mems] = await Promise.all([
        communityService.getMessages(),
        communityService.getMembers(),
      ]);
      setMessages(msgs);
      setMembers(mems);
    } catch (e) {
      console.error('Erreur chargement communauté', e);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();

    // Realtime messages
    const channel = communityService.subscribeToMessages((newMsg) => {
      setMessages(prev => {
        // Évite les doublons
        if (prev.some(m => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
    });

    // Mettre offline à la déconnexion
    return () => {
      if (user) {
        communityService.setOnlineStatus(user.id, false).catch(() => {});
      }
      channel.unsubscribe();
    };
  }, [loadData, user]);

  const sendMessage = async (payload: SendMessagePayload) => {
    if (!user) throw new Error('Non connecté');
    const newMsg = await communityService.sendMessage(payload, user.id);
    setMessages(prev => {
      if (prev.some(m => m.id === newMsg.id)) return prev;
      return [...prev, newMsg];
    });
  };

  const deleteMessage = async (id: string) => {
    await communityService.deleteMessage(id);
    setMessages(prev => prev.filter(m => m.id !== id));
  };

  const refreshMembers = async () => {
    const mems = await communityService.getMembers();
    setMembers(mems);
  };

  const updateMemberRole = async (userId: string, role: 'admin' | 'member') => {
    await communityService.updateMemberRole(userId, role);
    await refreshMembers();
  };

  const removeMember = async (userId: string) => {
    await communityService.removeMember(userId);
    await refreshMembers();
  };

  return (
    <CommunityContext.Provider
      value={{
        messages,
        members,
        loading,
        onlineCount,
        isAdmin,
        sendMessage,
        deleteMessage,
        refreshMembers,
        updateMemberRole,
        removeMember,
      }}
    >
      {children}
    </CommunityContext.Provider>
  );
}

export const useCommunity = () => {
  const context = useContext(CommunityContext);
  if (!context) throw new Error('useCommunity doit être utilisé dans CommunityProvider');
  return context;
};