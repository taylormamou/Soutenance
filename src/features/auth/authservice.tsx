// src/features/auth/authService.ts
import { supabase } from 'src/lib/supabase';
import { LoginCredentials, RegisterData } from './types';

export const authService = {

  // ── Inscription ─────────────────────────────────────────────────────────────
  async register(data: RegisterData) {
    // 1. Créer le compte Auth + métadonnées (lues par le trigger si présent)
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          prenom: data.prenom,
          nom: data.nom,
          telephone: data.telephone ?? null,
          niveau_lsf: data.niveauLSF ?? 'debutant',
          role: data.role ?? 'learner',
        },
      },
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error('Création du compte échouée.');

    // 2. Profil : upsert = pas d'erreur si le trigger l'a déjà créé
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert(
        {
          id: authData.user.id,
          prenom: data.prenom,
          nom: data.nom,
          email: data.email,
          telephone: data.telephone ?? null,
          niveau_lsf: data.niveauLSF ?? 'debutant',
          role: data.role ?? 'learner',
          xp: 0,
          streak: 0,
        },
        { onConflict: 'id' }
      );

    if (profileError) throw profileError;

    return authData;
  },

  // ── Connexion email/password ─────────────────────────────────────────────────
  async login(credentials: LoginCredentials) {
    const { data, error } = await supabase.auth.signInWithPassword(credentials);
    if (error) throw error;
    return data;
  },

  // ── Déconnexion ──────────────────────────────────────────────────────────────
  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  // ── Reset password (OTP) ─────────────────────────────────────────────────────
  async resetPassword(email: string) {
    console.log('[OTP] Envoi vers :', email);
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    console.log('[OTP] Résultat :', error ?? 'OK ✓');
    if (error) throw error;
  },

  // ── Mise à jour du mot de passe (après OTP) ──────────────────────────────────
  async updatePassword(newPassword: string) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  },

  // ── Session active ───────────────────────────────────────────────────────────
  async getSession() {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return session;
  },
};