"use client";

import { CollectionLink } from "./CollectionNavigation";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/i18n/LanguageProvider";
import { Rosette } from "./CardFace";
import { LanguageSwitcher } from "./LanguageSwitcher";
import styles from "./Navigation.module.css";

export function Navigation() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const review = pathname === "/design-review";
  const tables = pathname === "/tables" || pathname.startsWith("/tables/");
  const cards = pathname === "/cards";
  const rounds = pathname === "/rounds" || pathname.startsWith("/rounds/");
  const simulations = pathname === "/simulations" || pathname.startsWith("/simulations/");
  const destination = review ? "review" : tables ? "tablesTitle" : cards ? "cardsTitle" : pathname === "/rounds/play" ? "playTitle"
    : pathname === "/rounds/history" ? "historyTitle" : rounds ? "roundsTitle" : pathname === "/simulations/history" ? "simulationHistoryTitle"
    : simulations ? "simulationsTitle" : null;
  const title = destination ? `${t(destination)} · ${t("app")}` : t("app");

  return (
    <>
      <title>{title}</title>
      <div className="content-frame">
        <a href="#main-content" className="skip-link">{t("skip")}</a>
        <header className={styles.header}>
          <CollectionLink className={styles.brand} href="/rounds" aria-label={t("app")}>
            <Rosette />
            <span>Lotería</span> <small>4×4</small>
          </CollectionLink>
          <nav className={styles.nav} aria-label={t("mainNavigation")}>
            <CollectionLink href="/rounds" aria-current={rounds ? "page" : undefined}>{t("roundsTitle")}</CollectionLink>
            <CollectionLink href="/tables" aria-current={tables ? "page" : undefined}>{t("tablesTitle")}</CollectionLink>
            <CollectionLink href="/cards" aria-current={cards ? "page" : undefined}>{t("cardsTitle")}</CollectionLink>
            <CollectionLink href="/simulations" aria-current={simulations ? "page" : undefined}>{t("simulationsTitle")}</CollectionLink>
            {process.env.NODE_ENV === "development" && (
              <CollectionLink href="/design-review" aria-current={review ? "page" : undefined}>{t("review")}</CollectionLink>
            )}
          </nav>
          <div className={styles.switcher}><LanguageSwitcher /></div>
          {review && <span className={styles.status}><span aria-hidden="true" />{t("fixtureStatus")}</span>}
        </header>
      </div>
    </>
  );
}
