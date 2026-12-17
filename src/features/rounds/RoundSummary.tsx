"use client";

import type { DisplayCard } from "@/components/CardFace";
import { Dialog } from "@/components/Dialog";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { TableGrid } from "@/components/TableGrid";
import { deriveMarks } from "@/domain/game";
import { formatDate, formatNumber } from "@/i18n/format";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { RoundRecord, TableSnapshot } from "@/storage/schema";
import styles from "./Rounds.module.css";

export function DrawSequence({ numbers, label }: { numbers: readonly number[]; label: string }) {
  const { locale } = useLanguage();
  return (
    <ol role="list" className={styles.chips} aria-label={label}>
      {numbers.map((number) => <li key={number}>{formatNumber(locale, number)}</li>)}
    </ol>
  );
}

export function RoundTables({ participants, drawn, cards, inSummary = false }: {
  participants: readonly TableSnapshot[];
  drawn: readonly number[];
  cards: ReadonlyMap<number, DisplayCard>;
  inSummary?: boolean;
}) {
  const { t } = useLanguage();
  const allDrawn = new Set(drawn);
  const Heading = inSummary ? "h4" : "h2";
  return (
    <div className={styles.tables}>
      {participants.map((table) => {
        const title = t("table", { number: table.id });
        const marks = deriveMarks(table, allDrawn);
        return (
          <section key={table.id} className={styles.table} aria-label={title}>
            <div className={styles.tableHeading}>
              <Heading>{title}</Heading>
              <p>{t("markedCount", { count: marks.size })}</p>
            </div>
            <TableGrid label={title} marks={marks} cells={table.cells.map((number) => cards.get(number) ?? { number })} />
          </section>
        );
      })}
    </div>
  );
}

export function RoundSummary({ round, cards, onDismiss }: {
  round: RoundRecord;
  cards: ReadonlyMap<number, DisplayCard>;
  onDismiss: () => void;
}) {
  const { locale, t } = useLanguage();
  const tableName = (id: number) => t("table", { number: id });

  return (
    <Dialog title={t("roundResult", { number: round.roundNumber })} languageSelector={<LanguageSwitcher />} onDismiss={onDismiss}>
      <div className={styles.summary}>
        <p className={styles.winner}>{t("winner", { number: round.winnerId })}</p>
        <p className={styles.muted}>
          <time dateTime={round.finishedAt}>{formatDate(locale, round.finishedAt)}</time>
          {" · "}{t("roundSnapshotCount", { count: round.participants.length })}
          {" · "}{t("drawn", { count: round.drawn.length })}
        </p>
        <section className={styles.stack}>
          <h3>{t("finishingTables")}</h3>
          <p>{new Intl.ListFormat(locale).format(round.finishers.map(tableName))}</p>
        </section>
        {round.tiebreak.length > 0 && (
          <section className={styles.stack}>
            <h3>{t("tiebreakCards")}</h3>
            <ul>
              {round.tiebreak.map(({ tableId, cardNumber }) => (
                <li key={tableId}>{t("tiebreakAssignment", { table: tableName(tableId), number: cardNumber })}</li>
              ))}
            </ul>
          </section>
        )}
        <section className={styles.stack}>
          <h3>{t("orderedDraws")}</h3>
          <DrawSequence label={t("orderedDraws")} numbers={round.drawn} />
        </section>
        <section className={styles.stack}>
          <h3>{t("roundSnapshots")}</h3>
          <RoundTables participants={round.participants} drawn={round.drawn} cards={cards} inSummary />
        </section>
      </div>
    </Dialog>
  );
}
