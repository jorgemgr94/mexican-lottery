"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Locale } from "./format";
import { translate } from "./messages";

type LanguageContextValue = {
  locale: Locale;
  changeLanguage: (locale: Locale, source: string) => void;
  announcementSource: string | null;
  t: (key: Parameters<typeof translate>[1], values?: Parameters<typeof translate>[2]) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [{ locale, announcementSource }, setLanguage] = useState<{
    locale: Locale;
    announcementSource: string | null;
  }>({ locale: "en-US", announcementSource: null });

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return (
    <LanguageContext.Provider value={{
      locale,
      announcementSource,
      changeLanguage: (selected, source) => setLanguage({ locale: selected, announcementSource: source }),
      t: (key, values) => translate(locale, key, values),
    }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("LanguageProvider is required.");
  return context;
}
