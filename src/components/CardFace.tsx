"use client";

import Image from "next/image";
import { useState } from "react";
import { isCardNumber } from "@/domain/collection";
import { useLanguage } from "@/i18n/LanguageProvider";
import styles from "./TableGrid.module.css";

export type DisplayCard = {
  number: number;
  name?: string;
};

export function Rosette() {
  return <span className="rosette" aria-hidden="true"><span /></span>;
}

export function CardIllustration({ number, compact = false }: { number: number; compact?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed || !isCardNumber(number)) return null;

  const filename = String(number).padStart(2, "0");
  return (
    <span className={compact ? styles.compactPicture : styles.picture} data-card-picture>
      <Image src={`/cards/${filename}.webp`} alt="" fill unoptimized
        loading={compact ? "lazy" : "eager"} onError={() => setFailed(true)} />
    </span>
  );
}

export function CardFace({ number, name }: DisplayCard) {
  const { t } = useLanguage();

  return (
    <span className={styles.face} data-card-face>
      <CardIllustration key={number} number={number} />
      <span className={styles.faceNumber} aria-hidden="true">{number}</span>
      <span className={styles.faceName}>
        {name && <span className="visually-hidden">{t("card", { number })} · </span>}
        {name ?? t("card", { number })}
      </span>
    </span>
  );
}
