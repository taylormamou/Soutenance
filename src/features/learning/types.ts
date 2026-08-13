// src/features/learning/types.ts
export type UserLevel = 'debutant' | 'intermediaire' | 'expert';

export interface Lesson {
  id:          string;
  title:       string;
  description?: string;
  category:    'alphabet' | 'nombres' | 'salutations' | 'famille' | 'questions' | 'expressions' | 'autre';
  level:       UserLevel;
  videoUrl:    string;   // URL Supabase Storage (vide = placeholder affiché)
  signe:       string;
  traduction:  string;
  duration:    number;   // secondes
  xpReward:   number;
  difficulty:  1 | 2 | 3;
}

export interface Category {
  id:          string;
  title:       string;
  emoji:       string;
  description: string;
  lessonCount: number;
  color:       string;
  level:       UserLevel;
}

export interface LearningProgress {
  currentLevel:     UserLevel;
  totalXP:          number;
  streak:           number;
  completedLessons: string[];   // IDs
  lastActivityDate: string;
}

export interface LearningContextType {
  lessons:              Lesson[];
  categories:           Category[];
  progress:             LearningProgress;
  loading:              boolean;
  completeLesson:       (lessonId: string) => Promise<void>;
  getLessonsByCategory: (categoryId: string) => Lesson[];
  getLessonsByLevel:    (level: UserLevel) => Lesson[];
}