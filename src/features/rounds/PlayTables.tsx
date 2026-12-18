"use client";

import { tableDisplayName } from "@/domain/tableNames";

import { useLayoutEffect, useRef, useState } from "react";
import { Dialog } from "@/components/Dialog";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { TableGrid } from "@/components/TableGrid";
import type { DisplayCard } from "@/components/CardFace";
import { rankTables } from "@/domain/rankTables";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { TableSnapshot } from "@/storage/schema";
import styles from "./LaFeria.module.css";

export function PlayTables({ participants, drawn, cards }: {
  participants: readonly TableSnapshot[]; drawn: readonly number[]; cards: ReadonlyMap<number, DisplayCard>;
}) {
  const { t } = useLanguage();
  const scroll = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<number>();
  const ranked = rankTables(participants, drawn);
  const marks = new Set(drawn);
  const selected = participants.find((table) => table.id === opened);
  useLayoutEffect(() => { if (scroll.current) scroll.current.scrollTop = 0; }, [drawn.length]);
  const title = (table: TableSnapshot) => tableDisplayName(table, t("table", { number: table.id }));
  const cells = (table: TableSnapshot) => table.cells.map((number) => cards.get(number) ?? { number });

  return <section className={styles.boards}>
    <div className={styles.ranking}>
      <strong>{t("tablesInPlay", { count: participants.length })}</strong>
      <span>{t("mostMarksFirst")}</span>
    </div>
    <div ref={scroll} className={styles.matrix} role="region" aria-label={t("rankedTables")} tabIndex={0}>
      {ranked.map(({ table, markedCount }) => <section key={table.id} className={styles.board} aria-label={title(table)}>
        <div className={styles.boardHeading}>
          <h2>{title(table)}</h2>
          <span aria-label={t("markedCount", { count: markedCount })}>{markedCount}/16</span>
        </div>
        <TableGrid label={title(table)} cells={cells(table)} marks={marks} />
        <button className={styles.enlarge} aria-label={t("enlargeTable", { number: table.id })}
          onClick={(event) => { event.currentTarget.focus({ preventScroll: true }); setOpened(table.id); }} />
      </section>)}
    </div>
    {selected && <Dialog title={title(selected)} languageSelector={<LanguageSwitcher />} onDismiss={() => setOpened(undefined)}>
      <div className={styles.enlarged}><TableGrid label={title(selected)} cells={cells(selected)} marks={marks} /></div>
    </Dialog>}
  </section>;
}
