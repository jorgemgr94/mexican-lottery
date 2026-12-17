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
    <div className={styles.face} data-picture={picture ? "true" : undefined}>
      {picture ? (
        <div className={styles.picture}>
          <Image src={picture} alt="" fill unoptimized />
        </div>
      ) : (
        <div className={styles.cardOrnament}><Rosette /></div>
      )}
      <div className={styles.faceNumber} aria-hidden="true">{number}</div>
      <div className={styles.faceName}>
        {name && <span className="visually-hidden">{t("card", { number })} · </span>}
        {name ?? t("card", { number })}
      </div>
      {!picture && (
        <div className={styles.cardCorners} aria-hidden="true"><Rosette /><Rosette /></div>
      )}
    </div>
  );
}
