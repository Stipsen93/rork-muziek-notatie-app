import { useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import createContextHook from '@nkzw/create-context-hook';
import { Language, Translations, translations } from '@/constants/translations';

const LANGUAGE_KEY = 'issimo_language';

export const [LanguageProvider, useLanguage] = createContextHook(() => {
  const [language, setLanguageState] = useState<Language>('nl');
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    void AsyncStorage.getItem(LANGUAGE_KEY).then((stored) => {
      if (stored === 'en' || stored === 'nl') {
        setLanguageState(stored);
      }
      setIsLoaded(true);
      console.log('[Language] Loaded language:', stored ?? 'nl (default)');
    });
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang);
    AsyncStorage.setItem(LANGUAGE_KEY, lang).catch((err) => {
      console.log('[Language] Save error:', err);
    });
    console.log('[Language] Changed to:', lang);
  }, []);

  const t: Translations = useMemo(() => translations[language], [language]);

  return useMemo(() => ({
    language,
    setLanguage,
    t,
    isLoaded,
  }), [language, setLanguage, t, isLoaded]);
});
