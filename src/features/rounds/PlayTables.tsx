"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Dialog } from "@/components/Dialog";
import { TableGrid } from "@/components/TableGrid";
import type { DisplayCard } from "@/components/CardFace";
import { rankTables } from "@/domain/rankTables";
import { tableDisplayName } from "@/domain/tableNames";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { RoundRecord, TableSnapshot } from "@/storage/schema";
import styles from "./LaFeria.module.css";
import victory from "./Victory.module.css";

export function PlayTables({
  participants,
  drawn,
  cards,
  result,
}: {
  participants: readonly TableSnapshot[];
  drawn: readonly number[];
  cards: ReadonlyMap<number, DisplayCard>;
  result?: Pick<RoundRecord, "finishers" | "winnerId">;
}) {
  const { locale, t } = useLanguage();
  const scroll = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<number>();
  const ranked = rankTables(participants, drawn);
  const marks = new Set(drawn);
  const selected = participants.find((table) => table.id === opened);
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [drawn.length]);
  const title = (table: TableSnapshot) => tableDisplayName(table, t("table", { number: table.id }));
  const cells = (table: TableSnapshot) => table.cells.map((number) => cards.get(number) ?? { number });
  const finishers = participants.filter((table) => result?.finishers.includes(table.id));
  const winner = finishers.find((table) => table.id === result?.winnerId);
  const tied = finishers.length > 1;

  return (
    <section className={winner ? `${styles.boards} ${victory.boards}` : styles.boards}>
      <div className={winner ? victory.announcement : styles.ranking} role="status" aria-atomic="true">
        {winner ? (
          <>
            <strong lang="es-MX">¡Lotería! </strong>
            {tied && (
              <span className="visually-hidden">
                {t("sharedFinishers", { tables: new Intl.ListFormat(locale).format(finishers.map(title)) })}
                .{" "}
              </span>
            )}
            <span>{t(tied ? "winsTiebreak" : "namedWinner", { table: title(winner) })}</span>
          </>
        ) : (
          <strong>{t("tablesInPlay", { count: participants.length })}</strong>
        )}
      </div>
      <div ref={scroll} className={styles.matrix} role="region" aria-label={t("rankedTables")} tabIndex={0}>
        {ranked.map(({ table, markedCount }) => {
          const won = table.id === winner?.id;
          const complete = result?.finishers.includes(table.id);
          return (
            <section
              key={table.id}
              className={complete ? `${styles.board} ${victory.finisher}` : styles.board}
              aria-label={title(table)}
              data-winner={won || undefined}
            >
              {complete && (
                <div className={victory.ribbon}>
                  {won && (
                    <svg width="18" height="16" viewBox="0 0 24 20" fill="currentColor" aria-hidden="true">
                      <path d="M2 4l6 4 4-7 4 7 6-4-3 11H5zM5 17h14v2H5z" />
                    </svg>
                  )}
                  {t(won ? "winnerBadge" : "finisherBadge")}
                </div>
              )}
              <div className={styles.boardHeading}>
                <h2>{title(table)}</h2>
                <span aria-label={t("markedCount", { count: markedCount })}>{markedCount}/16</span>
              </div>
              <TableGrid label={title(table)} cells={cells(table)} marks={marks} />
              <button
                className={styles.enlarge}
                aria-label={t("enlargeTable", { number: table.id })}
                onClick={(event) => {
                  event.currentTarget.focus({ preventScroll: true });
                  setOpened(table.id);
                }}
              />
            </section>
          );
        })}
      </div>
      {selected && (
        <Dialog title={title(selected)} onDismiss={() => setOpened(undefined)}>
          <div className={styles.enlarged}>
            <TableGrid label={title(selected)} cells={cells(selected)} marks={marks} />
          </div>
        </Dialog>
      )}
    </section>
  );
}
