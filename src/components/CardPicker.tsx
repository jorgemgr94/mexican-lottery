"use client";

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
  const cell = t("cellPosition", { row: Math.floor(position / 4) + 1, column: position % 4 + 1 });

  return (
    <Dialog title={t("chooseCard")} description={t("pickerHelp", { position: cell })}
      languageSelector={<LanguageSwitcher />} onDismiss={onDismiss}>
      <ul className={styles.picker} aria-label={t("cardLibrary")} role="list">
        {[...cards.values()].map((card) => {
          const label = t("card", { number: card.number });
          const alreadyUsed = used.has(card.number);
          const description = `used-card-${card.number}`;
          return (
            <li key={card.number}>
              <button type="button" className={styles.pickerButton}
                aria-label={card.name ? `${label}, ${card.name}` : label}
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
