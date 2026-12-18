"use client";

import { AppIcon } from "./AppIcon";
import { cardDisplayName } from "@/domain/deckNames";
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
  return <span aria-hidden="true"><AppIcon size={40} /></span>;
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

  const numberLabel = t("card", { number });
  const displayedName = cardDisplayName(number, name);

  return (
    <span className={styles.face} data-card-face>
      <CardIllustration key={number} number={number} />
      <span className={styles.faceNumber} aria-hidden="true">{number}</span>
      <span className={styles.faceName}>
        {displayedName && <span className="visually-hidden">{numberLabel} · </span>}
        {displayedName ?? numberLabel}
      </span>
    </span>
  );
}
