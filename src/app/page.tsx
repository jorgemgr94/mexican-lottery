"use client";

import { useLanguage } from "@/i18n/LanguageProvider";

export default function Home() {
  const { t } = useLanguage();

  return (
    <main id="main-content" className="content-frame" tabIndex={-1} style={{ paddingBlock: "var(--space-6)" }}>
      <h1>{t("app")}</h1>
      <p>{t("collectionIntro")}</p>
    </main>
  );
}
