"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { loadLanguage, saveLanguage } from "@/storage/preferences";
import type { LoteriaDatabase } from "@/storage/schema";
import { StorageError } from "@/storage/transactions";
import type { Locale } from "./format";
import { translate } from "./messages";

type LanguageContextValue = {
  locale: Locale;
  changeLanguage: (locale: Locale, source: string) => void;
  announcementSource: string | null;
  ready: boolean;
  preferenceError: "read" | "save" | null;
  retryLanguage: () => void;
  t: (key: Parameters<typeof translate>[1], values?: Parameters<typeof translate>[2]) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children, database, opening }: {
  children: ReactNode;
  database: LoteriaDatabase | null;
  opening: boolean;
}) {
  const [locale, setLocale] = useState<Locale>("en-US");
  const [announcementSource, setAnnouncementSource] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [preferenceError, setPreferenceError] = useState<LanguageContextValue["preferenceError"]>(null);
  const [readAttempt, setReadAttempt] = useState(0);
  const explicitChoice = useRef<Locale | null>(null);
  const loadedPreference = useRef(false);
  const writes = useRef(Promise.resolve());
  const writeRevision = useRef(0);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    if (opening || loadedPreference.current) return;
    let active = true;

    async function initialize() {
      try {
        const language = await (database ? loadLanguage(database) : Promise.resolve("en-US" as const));
        if (active && database && explicitChoice.current === null) {
          loadedPreference.current = true;
          setLocale(language);
          setPreferenceError(null);
        }
      } catch {
        if (active && explicitChoice.current === null) setPreferenceError("read");
      } finally {
        if (active) setReady(true);
      }
    }

    void initialize();
    return () => { active = false; };
  }, [database, opening, readAttempt]);

  function enqueueSave(language: Locale) {
    const revision = ++writeRevision.current;
    setPreferenceError(null);
    const save = writes.current.then(() => {
      if (!database) throw new StorageError("unavailable");
      return saveLanguage(database, language);
    });
    writes.current = save.catch(() => {
      if (revision === writeRevision.current) setPreferenceError("save");
    });
  }

  function changeLanguage(selected: Locale, source: string) {
    explicitChoice.current = selected;
    setLocale(selected);
    setAnnouncementSource(source);
    enqueueSave(selected);
  }

  function retryLanguage() {
    if (explicitChoice.current) enqueueSave(explicitChoice.current);
    else setReadAttempt((attempt) => attempt + 1);
  }

  return (
    <LanguageContext.Provider value={{
      locale, announcementSource, changeLanguage, ready, preferenceError, retryLanguage,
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
