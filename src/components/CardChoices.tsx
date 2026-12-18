"use client";

import { useState } from "react";
import { cardDisplayName } from "@/domain/deckNames";
import { matchesCard } from "@/domain/cardSearch";
import { useLanguage } from "@/i18n/LanguageProvider";
import { CardFace, type DisplayCard } from "./CardFace";
import { TextInput } from "./Controls";
import styles from "@/features/collection.module.css";

export function CardChoices({ cards, used, onChoose, disabled = false }: {
  cards: ReadonlyMap<number, DisplayCard>; used: ReadonlySet<number>;
  onChoose: (number: number) => void; disabled?: boolean;
}) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const visible = [...cards.values()].filter((card) => matchesCard(card.number, card.name, search));
  return <div className={styles.choices}>
    <TextInput label="searchCards" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
    <ul className={styles.picker} role="list" aria-label={t("quickCardEntry")}>
      {visible.map((card) => <li key={card.number}>
        <button type="button" className={styles.pickerButton} disabled={disabled}
          aria-label={`${t("card", { number: card.number })}, ${cardDisplayName(card.number, card.name)}`}
          onClick={() => onChoose(card.number)}>
          <CardFace {...card} />
          {used.has(card.number) && <span className={styles.used}>✓ {t("cardUsed")}</span>}
        </button>
      </li>)}
    </ul>
    {!visible.length && <p role="status">{t("noMatchingCards")}</p>}
  </div>;
}
