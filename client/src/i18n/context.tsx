import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { type Language, type Translations, translations, languageNames, languageFlags } from "./translations";

const LANG_STORAGE_KEY = "xplaybot_admin_lang";
const DEFAULT_LANG: Language = "ko";

interface I18nContextValue {
  lang: Language;
  t: Translations;
  setLang: (lang: Language) => void;
  languageNames: typeof languageNames;
  languageFlags: typeof languageFlags;
  availableLanguages: Language[];
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const stored = localStorage.getItem(LANG_STORAGE_KEY) as Language | null;
      if (stored && stored in translations) return stored;
    } catch {}
    return DEFAULT_LANG;
  });

  const setLang = useCallback((newLang: Language) => {
    setLangState(newLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, newLang);
    } catch {}
  }, []);

  const value: I18nContextValue = {
    lang,
    t: translations[lang],
    setLang,
    languageNames,
    languageFlags,
    availableLanguages: Object.keys(translations) as Language[],
  };

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
