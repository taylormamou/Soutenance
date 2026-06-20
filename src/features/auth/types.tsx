// src/features/auth/types.ts

export interface User {
  id:          string;
  prenom:      string;
  nom:         string;
  email:       string;
  telephone?:  string;
  avatarUrl?:  string;
  niveauLSF:   'debutant' | 'intermediaire' | 'avance' | 'natif';
  role:        'learner' | 'interpreter' | 'deaf' | 'researcher';
  xp:          number;
  streak:      number;
  createdAt?:  string;
}

export interface LoginCredentials {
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