// src/features/auth/AuthProvider.tsx
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from 'src/lib/supabase';
import { authService } from 'src/features/auth/authservice';
import { User, LoginCredentials, RegisterData } from './types';

// ── Types du contexte ─────────────────────────────────────────────────────────
interface AuthContextType {
  user:        User | null;
  loading:     boolean;
  login:       (credentials: LoginCredentials) => Promise<void>;
  register:    (data: RegisterData)            => Promise<void>;
  logout:      ()                              => Promise<void>;
  refreshUser: ()                              => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ── Provider ──────────────────────────────────────────────────────────────────
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user,    setUser]    = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Charge le profil depuis `profiles` en fonction de la session active
  const refreshUser = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        setUser(null);
        return;
      }
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (error) throw error;
      setUser(data as User);
    } catch {
      setUser(null);
    }
  }, []);

  // Chargement initial + écoute des changements de session
  useEffect(() => {
    refreshUser().finally(() => setLoading(false));

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          refreshUser();
        } else {
          setUser(null);
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [refreshUser]);

  // ── Actions exposées ─────────────────────────────────────────────────────────
  const login = async (credentials: LoginCredentials) => {
    await authService.login(credentials);
    await refreshUser();
  };

  const register = async (data: RegisterData) => {
    await authService.register(data);
    await refreshUser();
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth doit être utilisé dans un AuthProvider');
  return context;
};