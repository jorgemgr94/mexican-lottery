"use client";

import { useId, useRef } from "react";
import { locales, type Locale } from "@/i18n/format";
import { useLanguage } from "@/i18n/LanguageProvider";
import { Button, Status } from "./Controls";
import styles from "./Controls.module.css";

const optionNames: Record<Locale, string> = { "en-US": "English", "es-MX": "Español" };

export function LanguageSwitcher() {
  const id = useId();
  const selector = useRef<HTMLSelectElement>(null);
  const { locale, changeLanguage, announcementSource, preferenceError, retryLanguage, t } = useLanguage();

  return (
    <div>
      <div className={styles.language}>
        <label htmlFor={id}>{t("language")}</label>
        <span className={styles.selectFrame}>
          <select
            id={id}
            ref={selector}
            className={styles.input}
            value={locale}
            onChange={(event) => {
              const selected = locales.find((option) => option === event.target.value);
              if (selected) changeLanguage(selected, id);
            }}
          >
            {locales.map((option) => <option key={option} lang={option} value={option}>{optionNames[option]}</option>)}
          </select>
        </span>
        <span className="visually-hidden" role="status">
          {announcementSource === id ? t("languageChanged") : ""}
        </span>
      </div>
      {preferenceError && (
        <div className={styles.field}>
          <Status error>{t(preferenceError === "read" ? "languageReadFailed" : "languageSaveFailed")}</Status>
          <Button
            variant="text"
            label={preferenceError === "read" ? "languageRetryLoad" : "languageRetrySave"}
            onClick={() => {
              selector.current?.focus();
              retryLanguage();
            }}
          />
        </div>
      )}
    </div>
  );
}
