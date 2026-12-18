"use client";

import { tableDisplayName } from "@/domain/tableNames";

import type { ReactNode } from "react";
import type { DisplayCard } from "@/components/CardFace";
import { TableGrid } from "@/components/TableGrid";
import { rankedPairs } from "@/domain/tableStatistics";
import { formatNumber, formatPercent } from "@/i18n/format";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { SimulationRecord } from "@/storage/schema";
import styles from "./Simulations.module.css";

export type Comparison = Omit<SimulationRecord, "savedAt">;

export function Results({ comparison, cards, actions }: {
  comparison: Comparison;
  cards: ReadonlyMap<number, DisplayCard>;
  actions?: ReactNode;
}) {
  const { locale, t } = useLanguage();
  const { settings, eligibleTables, completionCounts, regularDraws, tableTotals, pairTotals } = comparison;
  const table = (id: number) => tableDisplayName(eligibleTables.find((item) => item.id === id) ?? { id }, t("table", { number: id }));
  const countRate = (count: number, denominator: number) => denominator
    ? t("rate", { count, rate: formatPercent(locale, count / denominator) })
    : t("noAppearances");
  const groups = [
    ["oneFinisher", completionCounts.one], ["twoFinishers", completionCounts.two],
    ["moreFinishers", completionCounts.threeOrMore],
  ] as const;
  const draws = [
    ["minimum", regularDraws.min], ["mean", regularDraws.sum / settings.rounds], ["maximum", regularDraws.max],
  ] as const;
  const pairs = rankedPairs(pairTotals, eligibleTables);

  return (
    <div className={styles.results}>
      <div className={styles.stack}>
        <div className={styles.heading}><h2>{t("results")}</h2>{actions}</div>
        <p>{t("roundsCompared", { count: settings.rounds })}</p>
        <p className={styles.muted}>{t("simulationSettingsSummary", {
          mode: t(settings.mode === "fixed" ? "fixedGroup" : "randomSampling"), count: settings.groupSize,
        })}</p>
      </div>
      <section className={styles.stack}>
        <h3>{t("perTableResults")}</h3>
        <div className={styles.scroll} role="region" tabIndex={0} aria-label={t("perTableResults")}>
          <table className={styles.data}>
            <thead><tr>
              <th scope="col">{t("tableColumn")}</th><th scope="col">{t("appearances")}</th>
              <th scope="col">{t("wins")}</th><th scope="col">{t("ties")}</th>
            </tr></thead>
            <tbody>{tableTotals.map((row) => (
              <tr key={row.tableId}>
                <th scope="row">{table(row.tableId)}</th><td>{formatNumber(locale, row.appearances)}</td>
                <td>{countRate(row.wins, row.appearances)}</td><td>{countRate(row.ties, row.appearances)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
      <section className={styles.stack}>
        <h3>{t("completionGroups")}</h3>
        <dl className={styles.metrics}>
          {groups.map(([label, value]) => (
            <div className={styles.metric} key={label}>
              <dt>{t(label)}</dt><dd>{countRate(value, settings.rounds)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className={styles.stack}>
        <h3>{t("regularDraws")}</h3>
        <dl className={styles.metrics}>
          {draws.map(([label, value]) => (
            <div className={styles.metric} key={label}>
              <dt>{t(label)}</dt><dd>{formatNumber(locale, value)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className={styles.stack}>
        <h3>{t("tiedPairs")}</h3>
        {pairs.length ? (
          <div className={styles.scroll} role="region" tabIndex={0} aria-label={t("tiedPairs")}>
            <table className={styles.data}>
              <thead><tr>
                <th scope="col">{t("tiedPairs")}</th><th scope="col">{t("tieCount")}</th><th scope="col">{t("sharedCards")}</th>
              </tr></thead>
              <tbody>{pairs.map(({ lowerId, higherId, count, shared }) => (
                <tr key={`${lowerId},${higherId}`}>
                  <th scope="row">{t("pair", { left: lowerId, right: higherId })}</th>
                  <td>{formatNumber(locale, count)}</td><td>{shared.length ? shared.join(", ") : "—"}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p>{t("noTiedPairs")}</p>}
      </section>
      <details>
        <summary>{t("simulationOriginalTables")}</summary>
        <div className={styles.layouts}>
          {eligibleTables.map(({ id, cells, name }) => (
            <section className={styles.panel} key={id}>
              <h3>{tableDisplayName({ id, name }, table(id))}</h3>
              <TableGrid label={table(id)} cells={cells.map((number) => cards.get(number) ?? { number })} />
            </section>
          ))}
        </div>
      </details>
    </div>
  );
}
