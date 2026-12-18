"use client";

import { useState } from "react";
import { matchesCard } from "@/domain/cardSearch";
import { TextInput } from "./Controls";
import { cardDisplayName } from "@/domain/deckNames";
import { useLanguage } from "@/i18n/LanguageProvider";
import styles from "@/features/collection.module.css";
import { CardFace, type DisplayCard } from "./CardFace";
import { Dialog } from "./Dialog";
import { LanguageSwitcher } from "./LanguageSwitcher";

export function CardPicker({ cards, used, position, current, onChoose, onDismiss }: {
  cards: ReadonlyMap<number, DisplayCard>;
  used: ReadonlySet<number>;
  position: number;
  current: number | null;
  onChoose: (number: number) => void;
  onDismiss: () => void;
}) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const cell = t("cellPosition", { row: Math.floor(position / 4) + 1, column: position % 4 + 1 });

  return (
    <Dialog title={t("chooseCard")} description={t("pickerHelp", { position: cell })}
      languageSelector={<LanguageSwitcher />} onDismiss={onDismiss}>
      <TextInput label="searchCards" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
      <ul className={styles.picker} aria-label={t("cardLibrary")} role="list">
        {[...cards.values()].filter((card) => matchesCard(card.number, card.name, search)).map((card) => {
          const numberLabel = t("card", { number: card.number });
          const name = cardDisplayName(card.number, card.name);
          const label = name ? `${numberLabel}, ${name}` : numberLabel;
          const alreadyUsed = used.has(card.number);
          const description = `used-card-${card.number}`;
          return (
            <li key={card.number}>
              <button type="button" className={styles.pickerButton}
                aria-label={label}
                aria-pressed={current === card.number}
                aria-describedby={alreadyUsed ? description : undefined}
                onClick={() => onChoose(card.number)}>
                <CardFace {...card} />
                {alreadyUsed && <span id={description} className={styles.used}>{t("cardUsed")}</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
