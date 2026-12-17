"use client";

import { useId } from "react";
import { locales, type Locale } from "@/i18n/format";
import { useLanguage } from "@/i18n/LanguageProvider";
import styles from "./Controls.module.css";

const optionNames: Record<Locale, string> = { "en-US": "English", "es-MX": "Español" };

export function LanguageSwitcher() {
  const id = useId();
  const { locale, changeLanguage, announcementSource, t } = useLanguage();

  return (
    <div className={styles.language}>
      <label htmlFor={id}>{t("language")}</label>
      <span className={styles.selectFrame}>
        <select
          id={id}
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
  );
}
