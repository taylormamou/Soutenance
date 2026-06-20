// src/features/auth/authService.ts
import { supabase } from 'src/lib/supabase';
import { LoginCredentials, RegisterData } from './types';

export const authService = {

  // ── Inscription ─────────────────────────────────────────────────────────────
  async register(data: RegisterData) {
    // 1. Créer le compte Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email:    data.email,
      password: data.password,
    });
    if (authError) throw authError;
    if (!authData.user) throw new Error('Création du compte échouée.');

    // 2. Insérer le profil dans la table `profiles`
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id:         authData.user.id,     // même ID que auth.users
        prenom:     data.prenom,
        nom:        data.nom,
        email:      data.email,
        telephone:  data.telephone ?? null,
        niveau_lsf: data.niveauLSF ?? 'debutant',
        role:       data.role       ?? 'learner',
        xp:         0,
        streak:     0,
      });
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

  // authService.ts — resetPassword corrigé
async resetPassword(email: string) {
  console.log('[OTP] Envoi vers :', email);
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  // ❌ NE PAS mettre redirectTo ici → force un lien au lieu d'un code
  console.log('[OTP] Résultat :', error ?? 'OK ✓');
  if (error) throw error;
},

  // ── Mise à jour du mot de passe (après OTP) ──────────────────────────────────
  async updatePassword(newPassword: string) {
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  },

  // ── Récupérer la session active ──────────────────────────────────────────────
  async getSession() {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    return session;
  },
};