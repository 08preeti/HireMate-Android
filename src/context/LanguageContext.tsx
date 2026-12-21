import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { usePlatformSettings } from './PlatformSettingsContext';

export type Language = 'en' | 'hi' | 'mr';

const LANG_KEY = 'hiremate_language';

export const LANGUAGE_META: Record<Language, { label: string }> = {
  en: { label: 'English' },
  hi: { label: 'हिन्दी' },
  mr: { label: 'मराठी' },
};

interface LanguageContextValue {
  language: Language;
  enabledLanguages: Language[];
  setLanguage: (lang: Language) => void;
  L: (en: string, hi?: string, mr?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

async function readSavedLanguage(): Promise<Language | null> {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const v = window.localStorage.getItem(LANG_KEY);
      if (v === 'en' || v === 'hi' || v === 'mr') return v;
      return null;
    }
    const v = await SecureStore.getItemAsync(LANG_KEY);
    if (v === 'en' || v === 'hi' || v === 'mr') return v;
    return null;
  } catch {
    return null;
  }
}

async function persistLanguage(lang: Language): Promise<void> {
  try {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_KEY, lang);
      return;
    }
    await SecureStore.setItemAsync(LANG_KEY, lang);
  } catch {
    // Non-blocking
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const { languageCodes } = usePlatformSettings();
  const [language, setLangState] = useState<Language>('en');

  const enabledLanguages = useMemo<Language[]>(() => {
    const valid = (languageCodes || ['en', 'hi', 'mr']).filter(
      (c): c is Language => c === 'en' || c === 'hi' || c === 'mr',
    );
    return valid.length ? valid : ['en', 'hi', 'mr'];
  }, [languageCodes]);

  useEffect(() => {
    let active = true;
    void readSavedLanguage().then((saved) => {
      if (active && saved && enabledLanguages.includes(saved)) {
        setLangState(saved);
      }
    });
    return () => {
      active = false;
    };
  }, [enabledLanguages]);

  const setLanguage = useCallback((lang: Language) => {
    setLangState(lang);
    void persistLanguage(lang);
  }, []);

  const L = useCallback(
    (en: string, hi?: string, mr?: string) => {
      if (language === 'hi' && hi) return hi;
      if (language === 'mr' && mr) return mr;
      return en;
    },
    [language],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({ language, enabledLanguages, setLanguage, L }),
    [language, enabledLanguages, setLanguage, L],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider.');
  }
  return ctx;
}
