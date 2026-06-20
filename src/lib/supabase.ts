// src/lib/supabase.ts
import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl     = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage:            AsyncStorage,   // persiste la session sur l'appareil
    autoRefreshToken:   true,           // renouvelle le JWT automatiquement
    persistSession:     true,           // sauvegarde la session entre les relances
    detectSessionInUrl: false,          // inutile en mobile (pas de browser URL)
  },
});