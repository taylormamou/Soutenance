// src/features/auth/types.ts

export interface User {
  id:          string;
  prenom:      string;
  nom:         string;
  email:       string;
  telephone?:  string;
  avatar_url?:  string;
  niveauLSF:   'debutant' | 'intermediaire' | 'avance' | 'natif';
  role:        'learner' | 'interpreter' | 'deaf' | 'researcher';
  xp:          number;
  streak:      number;
  created_at?:  string;
}

export interface LoginCredentials {
  telephone: string;
  email:    string;
  password: string;
}

export interface RegisterData {
  prenom:      string;           // firstName du formulaire
  nom:         string;           // lastName du formulaire
  email:       string;
  password:    string;
  telephone?:  string;           // +{callingCode}{phone}
  niveauLSF?:  User['niveauLSF'];
  role?:       User['role'];
}