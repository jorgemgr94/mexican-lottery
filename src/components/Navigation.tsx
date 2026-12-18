"use client";

import { useLayoutEffect, useRef } from "react";
import { CollectionLink } from "./CollectionNavigation";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/i18n/LanguageProvider";
import { AppIcon } from "./AppIcon";
import { LanguageSwitcher } from "./LanguageSwitcher";
import styles from "./Navigation.module.css";

export function Navigation() {
  const pathname = usePathname();
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const update = () =>
      document.documentElement.style.setProperty("--navbar-height", element.offsetHeight + "px");
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const { t } = useLanguage();
  const tables = pathname === "/tables" || pathname.startsWith("/tables/");
  const cards = pathname === "/cards";
  const rounds = pathname === "/rounds" || pathname.startsWith("/rounds/");
  const simulations = pathname === "/simulations" || pathname.startsWith("/simulations/");
  const destination =
    pathname === "/tables/new/photo"
      ? "photoTitle"
      : pathname === "/tables/new"
        ? "emptyTable"
        : tables
          ? "tablesTitle"
          : cards
            ? "cardLibrary"
            : pathname === "/rounds/play"
              ? "playTitle"
              : pathname === "/rounds/history"
                ? "historyTitle"
                : rounds
                  ? "roundsTitle"
                  : pathname === "/simulations/history"
                    ? "simulationHistoryTitle"
                    : simulations
                      ? "simulationsTitle"
                      : null;
  const title = destination ? `${t(destination)} · ${t("app")}` : t("app");

  return (
    <>
      <title>{title}</title>
      <div ref={frame} className={`content-frame ${styles.frame}`}>
        <a href="#main-content" className="skip-link">
          {t("skip")}
        </a>
        <header className={`${styles.header} ${styles.feria}`}>
          <CollectionLink className={styles.brand} href="/rounds" aria-label={t("app")}>
            <AppIcon />
            <span>{t("app")}</span>
          </CollectionLink>
          <nav className={styles.nav} aria-label={t("mainNavigation")}>
            <CollectionLink href="/rounds" aria-current={rounds ? "page" : undefined}>
              {t("roundsTitle")}
            </CollectionLink>
            <CollectionLink href="/tables" aria-current={tables ? "page" : undefined}>
              {t("tablesTitle")}
            </CollectionLink>
            <CollectionLink href="/cards" aria-current={cards ? "page" : undefined}>
              {t("cardsTitle")}
            </CollectionLink>
            <CollectionLink href="/simulations" aria-current={simulations ? "page" : undefined}>
              {t("simulationsTitle")}
            </CollectionLink>
          </nav>
          <div className={styles.switcher}>
            <LanguageSwitcher />
          </div>
        </header>
      </div>
    </>
  );
}
