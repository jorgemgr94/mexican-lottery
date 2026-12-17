"use client";

import { useLanguage } from "@/i18n/LanguageProvider";

export default function Home() {
  const { t } = useLanguage();

  return (
    <main id="main-content" className="content-frame" tabIndex={-1} style={{ paddingBlock: "var(--space-6)" }}>
      <h1>{t("app")}</h1>
      {process.env.NODE_ENV === "development" && <p>{t("previewIntro")}</p>}
    </main>
  );
}
