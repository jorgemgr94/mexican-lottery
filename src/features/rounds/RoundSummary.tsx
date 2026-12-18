"use client";

import { tableDisplayName } from "@/domain/tableNames";

import { CardIllustration, type DisplayCard } from "@/components/CardFace";
import { Dialog } from "@/components/Dialog";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { TableGrid } from "@/components/TableGrid";
import { cardDisplayName } from "@/domain/deckNames";
import { deriveMarks } from "@/domain/game";
import { formatDate, formatNumber } from "@/i18n/format";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { RoundRecord, TableSnapshot } from "@/storage/schema";
import styles from "./Rounds.module.css";

export function DrawSequence({ numbers, label, cards }: {
  numbers: readonly number[]; label: string; cards: ReadonlyMap<number, DisplayCard>;
}) {
  const { t } = useLanguage();
  return <ol role="list" className={styles.resultDraws} aria-label={label}>
    {numbers.map((number, index) => <li key={number}>
      <span className={styles.drawPosition}>{t("drawPosition", { number: index + 1 })}</span>
      <div><CardIllustration number={number} /></div>
      <strong>{formatNumber("en-US", number)} · {cardDisplayName(number, cards.get(number)?.name)}</strong>
    </li>)}
  </ol>;
}

export function RoundTables({ participants, drawn, cards, inSummary = false, finishers = [] }: {
  participants: readonly TableSnapshot[];
  drawn: readonly number[];
  cards: ReadonlyMap<number, DisplayCard>;
  inSummary?: boolean;
  finishers?: readonly number[];
}) {
  const { t } = useLanguage();
  const allDrawn = new Set(drawn);
  const Heading = inSummary ? "h4" : "h2";
  return (
    <div className={styles.tables}>
      {participants.map((table) => {
        const title = tableDisplayName(table, t("table", { number: table.id }));
        const marks = deriveMarks(table, allDrawn);
        return (
          <section key={table.id} className={styles.table} aria-label={title}>
            <div className={styles.tableHeading}>
              <Heading>{title}</Heading>
              <p>{t("markedCount", { count: marks.size })}</p>
              {finishers.includes(table.id) && <span className={styles.finisherBadge}>{t("finisherBadge")}</span>}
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
  const tableName = (id: number) => tableDisplayName(round.participants.find((table) => table.id === id) ?? { id }, t("table", { number: id }));

  return (
    <Dialog variant="result" title={t("roundResult", { number: round.roundNumber })} languageSelector={<LanguageSwitcher />} onDismiss={onDismiss}>
      <div className={styles.summary}>
        {round.finishers.length > 1 && <div className={styles.sharedFinish}>
          <h3>{t("sharedFinishers", { tables: new Intl.ListFormat(locale).format(round.finishers.map(tableName)) })}</h3>
          <p>{t("tiebreakExplanation")}</p>
        </div>}
        {round.tiebreak.length > 0 && <p className={styles.eyebrow}>{t("finalWinner")}</p>}
        <p className={styles.winner}>{round.participants.find((table) => table.id === round.winnerId)?.name ? t("namedWinner", { table: tableName(round.winnerId) }) : t("winner", { number: round.winnerId })}</p>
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
            <ul className={styles.tiebreakCards}>
              {round.tiebreak.map(({ tableId, cardNumber }) => (
                <li key={tableId} data-winner={tableId === round.winnerId || undefined}>
                  <div><CardIllustration number={cardNumber} /></div>
                  <strong>{t("tiebreakAssignment", { table: tableName(tableId), number: cardNumber })}</strong>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className={styles.stack}>
          <h3>{t("orderedDraws")}</h3>
          <DrawSequence label={t("orderedDraws")} numbers={round.drawn} cards={cards} />
        </section>
        <section className={styles.stack}>
          <h3>{t("roundSnapshots")}</h3>
          <p className={styles.muted}>{t("snapshotHelp")}</p>
          <RoundTables participants={round.participants} drawn={round.drawn} cards={cards} finishers={round.finishers} inSummary />
        </section>
      </div>
    </Dialog>
  );
}
