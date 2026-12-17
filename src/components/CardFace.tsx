"use client";

import Image from "next/image";
import { useLanguage } from "@/i18n/LanguageProvider";
import styles from "./TableGrid.module.css";

export type DisplayCard = {
  number: number;
  name?: string;
  picture?: string;
};

export function Rosette() {
  return <span className="rosette" aria-hidden="true"><span /></span>;
}

export function CardFace({ number, name, picture }: DisplayCard) {
  const { t } = useLanguage();

  return (
    <span className={styles.face} data-card-face data-picture={picture ? "true" : undefined}>
      {picture ? (
        <span className={styles.picture} data-card-picture>
          <Image src={picture} alt="" fill unoptimized />
        </span>
      ) : (
        <span className={styles.cardOrnament} data-card-ornament><Rosette /></span>
      )}
      <span className={styles.faceNumber} aria-hidden="true">{number}</span>
      <span className={styles.faceName}>
        {name && <span className="visually-hidden">{t("card", { number })} · </span>}
        {name ?? t("card", { number })}
      </span>
      {!picture && (
        <span className={styles.cardCorners} aria-hidden="true"><Rosette /><Rosette /></span>
      )}
    </span>
  );
}
