"use client";

import { cardDisplayName } from "@/domain/deckNames";
import type { CellIssues } from "@/domain/collection";
import { useId } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { CardIllustration, type DisplayCard } from "./CardFace";
import styles from "./TableGrid.module.css";

export type GridCell = DisplayCard | null;

const issueMessages = {
  missing: "cardMissingCell",
  repeated: "duplicateCard",
  invalid: "cardInvalidCell",
} as const;

type TableGridProps = {
  label: string;
  cells: readonly GridCell[];
  marks?: ReadonlySet<number>;
  conflicts?: ReadonlySet<number>;
  issues?: CellIssues;
  onSelect?: (index: number) => void;
};

export function TableGrid({ label, cells, marks, conflicts, issues, onSelect }: TableGridProps) {
  const id = useId();
  const { t } = useLanguage();

  return (
    <ul className={styles.grid} aria-label={label} role="list">
      {cells.map((card, index) => {
        const position = t("cellPosition", { row: Math.floor(index / 4) + 1, column: (index % 4) + 1 });
        const genericName = card ? t("card", { number: card.number }) : t("addCard");
        const displayName = card && cardDisplayName(card.number, card.name);
        const name = displayName ? `${genericName}, ${displayName}` : genericName;
        const marked = card !== null && marks?.has(card.number);
        const issue = issues?.[index] ?? (conflicts?.has(index) ? "repeated" : undefined);
        const conflict = Boolean(issue);
        const errorText = issue && t(issueMessages[issue]);
        const cellLabel = `${position}: ${marked ? t("markedCell", { card: name }) : name}`;
        const descriptionId = `${id}-conflict-${index}`;
        const face = (
          <>
            {card && <CardIllustration key={card.number} number={card.number} compact />}
            <span className={card ? styles.cellNumber : undefined}>
              {card?.number ?? (onSelect ? "+" : "–")}
            </span>
            {conflict && <span className={styles.conflictMark}>!</span>}
          </>
        );

        return (
          <li key={index}>
            {onSelect ? (
              <button
                type="button"
                className={styles.cell}
                data-marked={marked || undefined}
                data-conflict={conflict || undefined}
                aria-label={cellLabel}
                aria-describedby={conflict ? descriptionId : undefined}
                onClick={(event) => {
                  event.currentTarget.focus();
                  onSelect(index);
                }}
              >
                <span className={styles.cellFace} aria-hidden="true">
                  {face}
                </span>
              </button>
            ) : (
              <div
                className={styles.cell}
                data-marked={marked || undefined}
                data-conflict={conflict || undefined}
              >
                <span className="visually-hidden">
                  {cellLabel}
                  {errorText && `. ${errorText}`}
                </span>
                <span className={styles.cellFace} aria-hidden="true">
                  {face}
                </span>
              </div>
            )}
            {onSelect && conflict && (
              <span id={descriptionId} className="visually-hidden">
                {errorText}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
