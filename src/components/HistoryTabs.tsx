"use client";

import { useLanguage } from "@/i18n/LanguageProvider";
import { CollectionLink } from "./CollectionNavigation";
import styles from "@/features/collection.module.css";

export function HistoryTabs({ active }: { active: "rounds" | "simulations" }) {
  const { t } = useLanguage();
  return <nav className={styles.historyTabs} aria-label={t("historyNavigation")}>
    <CollectionLink href="/rounds/history" aria-current={active === "rounds" ? "page" : undefined}>{t("historyTitle")}</CollectionLink>
    <CollectionLink href="/simulations/history" aria-current={active === "simulations" ? "page" : undefined}>{t("simulationHistoryTitle")}</CollectionLink>
  </nav>;
}
