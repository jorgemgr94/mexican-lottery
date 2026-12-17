"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/i18n/LanguageProvider";
import { Rosette } from "./CardFace";
import { LanguageSwitcher } from "./LanguageSwitcher";
import styles from "./Navigation.module.css";

export function Navigation() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const review = pathname === "/design-review";
  const title = review ? `${t("review")} · ${t("app")}` : t("app");

  return (
    <>
      <title>{title}</title>
      <div className="content-frame">
        <a href="#main-content" className="skip-link">{t("skip")}</a>
        <header className={styles.header}>
          <Link className={styles.brand} href="/" aria-label={t("app")}>
            <Rosette />
            <span>Lotería</span> <small>4×4</small>
          </Link>
          {process.env.NODE_ENV === "development" && (
            <nav className={styles.nav} aria-label={t("review")}>
              <Link href="/design-review" aria-current={review ? "page" : undefined}>{t("review")}</Link>
            </nav>
          )}
          <div className={styles.switcher}><LanguageSwitcher /></div>
          {review && <span className={styles.status}><span aria-hidden="true" />{t("fixtureStatus")}</span>}
        </header>
      </div>
    </>
  );
}
