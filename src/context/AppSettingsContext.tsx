// src/context/AppSettingsContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';
import * as Localization from 'expo-localization';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// ── Traductions ───────────────────────────────────────────────────────────────
const resources = {
  fr: {
    translation: {
      language:              'Langue',
      language_interface:    'Langue de l\'interface',
      choose_language:       'Choisis la langue dans laquelle tu veux utiliser Miroir IA.',
      available:             'Disponibles',
      coming_soon:           'Bientôt disponibles',
      soon:                  'Bientôt',
      local_languages_note:  'Les langues locales africaines sont en cours de développement.',
      language_changed:      'Langue changée',
      language_changed_to:   'L\'interface est maintenant en {name}.',
      coming_soon_message:   'Cette langue sera ajoutée prochainement !',
    },
  },
  en: {
    translation: {
      language:              'Language',
      language_interface:    'Interface Language',
      choose_language:       'Choose the language you want to use Miroir IA in.',
      available:             'Available',
      coming_soon:           'Coming Soon',
      soon:                  'Soon',
      local_languages_note:  'Local African languages are under development.',
      language_changed:      'Language Changed',
      language_changed_to:   'The interface is now in {name}.',
      coming_soon_message:   'This language will be added soon!',
    },
  },
};

// ── Initialisation i18n — une seule fois, guard contre double init ────────────
if (!i18n.isInitialized) {
  i18n.use(initReactI18next).init({
    resources,
    lng:          'fr',
    fallbackLng:  'fr',
    interpolation: { escapeValue: false },
    returnNull:         false,
    returnEmptyString:  false,
    // ✅ Désactive les logs qui peuvent polluer le rendu
    debug: false,
  });
}

// ── Types ─────────────────────────────────────────────────────────────────────
type ThemeMode = 'light' | 'dark' | 'system';

interface AppSettings {
  themeMode:    ThemeMode;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  language:     string;
  setLanguage:  (lang: string) => Promise<void>;
  isDark:       boolean;
}

// ── Context ───────────────────────────────────────────────────────────────────
const AppSettingsContext = createContext<AppSettings | undefined>(undefined);

// ── Provider ──────────────────────────────────────────────────────────────────
export function AppSettingsProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();

  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [language,  setLanguageState]  = useState<string>('fr');

  // ── Chargement des préférences sauvegardées ───────────────────────────────
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const [savedTheme, savedLang] = await Promise.all([
          AsyncStorage.getItem('themeMode'),
          AsyncStorage.getItem('language'),
        ]);

        // Thème
        if (savedTheme && (['light', 'dark', 'system'] as ThemeMode[]).includes(savedTheme as ThemeMode)) {
          setThemeModeState(savedTheme as ThemeMode);
        }

        // Langue
        let initialLang = 'fr';

        if (savedLang && ['fr', 'en'].includes(savedLang)) {
          initialLang = savedLang;
        } else {
          // Détection système
          const locales = Localization.getLocales();
          if (locales.length > 0) {
            const systemLang = locales[0].languageCode?.toLowerCase() ?? 'fr';
            initialLang = ['fr', 'en'].includes(systemLang) ? systemLang : 'fr';
          }
        }

        setLanguageState(initialLang);

        // ✅ Changement i18n uniquement si différent — évite les re-renders inutiles
        if (i18n.language !== initialLang) {
          await i18n.changeLanguage(initialLang);
        }

      } catch (e) {
        console.warn('Erreur chargement settings:', e);
        setLanguageState('fr');
        if (i18n.language !== 'fr') {
          await i18n.changeLanguage('fr');
        }
      }
    };

    loadSettings();
  }, []);

  // ── Setters persistants ───────────────────────────────────────────────────
  const setThemeMode = async (mode: ThemeMode): Promise<void> => {
    setThemeModeState(mode);
    await AsyncStorage.setItem('themeMode', mode);
  };

  const setLanguage = async (lang: string): Promise<void> => {
    if (!['fr', 'en'].includes(lang)) return;
    setLanguageState(lang);
    await i18n.changeLanguage(lang);
    await AsyncStorage.setItem('language', lang);
  };

  // ── isDark calculé ────────────────────────────────────────────────────────
  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' && systemScheme === 'dark');

  // ✅ JSX propre — aucun texte libre, aucun caractère invisible
  return (
    <AppSettingsContext.Provider
      value={{ themeMode, setThemeMode, language, setLanguage, isDark }}
    >
      {children}
    </AppSettingsContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────
export const useAppSettings = (): AppSettings => {
  const context = useContext(AppSettingsContext);
  if (!context) {
    throw new Error('useAppSettings doit être utilisé dans AppSettingsProvider');
  }
  return context;
};