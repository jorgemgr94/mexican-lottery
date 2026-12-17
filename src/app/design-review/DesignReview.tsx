"use client";

import { useEffect, useState } from "react";
import { CardFace } from "@/components/CardFace";
import { Button, Status, TextInput } from "@/components/Controls";
import { Dialog } from "@/components/Dialog";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { TableGrid, type GridCell } from "@/components/TableGrid";
import { formatNumber, formatPercent } from "@/i18n/format";
import { useLanguage } from "@/i18n/LanguageProvider";
import styles from "./DesignReview.module.css";

const drawn = [3, 26, 5, 33, 41, 12, 48, 10, 14, 22, 30, 6, 18, 16];
const recent = drawn.slice(-3).reverse();
const layouts = [
  { id: 3, cells: [4, 5, 33, 41, 26, 11, 10, 22, 8, 12, 45, 18, 52, 2, 16, 14] },
  { id: 8, cells: [3, 24, 17, 6, 30, 40, 11, 23, 10, 34, 5, 8, 19, 16, 43, 48] },
];
const marks = new Set(drawn);
const conflictCards = [7, 7, 33, 41, 26, 11, 10, 22, 8, 12, 45, 18, 52, 2, 16, 14];
const photoCards = [4, 5, 33, 41, 26, null, 10, 22, 8, 12, 45, null, 52, 2, 16, 14];
const pickerNumbers = Array.from({ length: 24 }, (_, index) => index + 1);

function cellsOf(numbers: readonly (number | null)[]): GridCell[] {
  return numbers.map((number) => number === null ? null : { number });
}

function Chips({ values }: { values: readonly number[] }) {
  return <ol className={styles.chips} role="list">{values.map((value) => <li key={value}>{value}</li>)}</ol>;
}

function ReviewLinks() {
  const { t } = useLanguage();

  const links = (
    <>
      <a href="#round">{t("round", { number: 12 })}</a>
      <a href="#editor">{t("tableEditor")}</a>
      <a href="#photo">{t("photoReview")}</a>
      <a href="#results">{t("results")}</a>
      <a href="#status">{t("status")}</a>
    </>
  );

  return (
    <>
      <nav className={styles.sections} aria-label={t("reviewSections")}>{links}</nav>
      <details className={styles.compactSections}>
        <summary>{t("reviewSections")}</summary>
        <nav aria-label={t("reviewSections")}>{links}</nav>
      </details>
    </>
  );
}

function ReferenceRound() {
  const { t } = useLanguage();
  const [prompt, setPrompt] = useState<"draws" | "cancel" | null>(null);
  const [drawState, setDrawState] = useState<"ready" | "pending" | "drawn">("ready");
  const [cancelled, setCancelled] = useState(false);

  useEffect(() => {
    if (drawState !== "pending") return;
    const timer = window.setTimeout(() => setDrawState("drawn"), 600);
    return () => window.clearTimeout(timer);
  }, [drawState]);

  return (
    <section id="round" aria-labelledby="round-title" className={styles.round}>
      <div className={styles.roundHeading}>
        <div>
          <h1 id="round-title">{t("round", { number: 12 })}</h1>
          <p>{t("tablesInPlay", { count: layouts.length })}</p>
        </div>
        <Button className={styles.cancelRound} variant="text" label="cancelRound" onClick={(event) => { event.currentTarget.focus(); setPrompt("cancel"); }} />
      </div>
      <aside className={styles.deck} aria-labelledby="current-card">
        <h2 id="current-card">{t("currentCard")}</h2>
        <CardFace number={16} />
        <p>{t("drawn", { count: drawn.length })}<span aria-hidden="true"> · </span>{t("remaining", { count: 54 - drawn.length })}</p>
        <Button
          className={styles.drawButton}
          label="draw"
          pending={drawState === "pending" ? "drawing" : undefined}
          variant="primary"
          onClick={() => setDrawState("pending")}
        />
        <span className="visually-hidden" role="status">
          {drawState === "drawn" && t("drawAccepted", { number: 16, count: drawn.length })}
        </span>
      </aside>
      <div className={styles.tables}>
        {layouts.map(({ id, cells }) => (
          <article className={styles.table} key={id}>
            <div className={styles.tableHeading}>
              <h2>{t("table", { number: id })}</h2>
              <p>{t("markedCount", { count: cells.filter((number) => marks.has(number)).length })}</p>
            </div>
            <TableGrid label={t("table", { number: id })} cells={cellsOf(cells)} marks={marks} />
          </article>
        ))}
      </div>
      <div className={styles.recent}>
        <div className={styles.recentCards}>
          <h2>{t("recentDraws")}</h2>
          <Chips values={recent} />
        </div>
        <Button variant="text" onClick={(event) => { event.currentTarget.focus(); setPrompt("draws"); }}>{t("drawHistory", { count: drawn.length })} <span aria-hidden="true">→</span></Button>
      </div>
      {cancelled && <Status>{t("cancelled", { number: 12 })}</Status>}
      {prompt === "draws" && (
        <Dialog title={t("drawHistory", { count: drawn.length })} languageSelector={<LanguageSwitcher />} onDismiss={() => setPrompt(null)}>
          <Chips values={drawn} />
        </Dialog>
      )}
      {prompt === "cancel" && (
        <Dialog
          title={t("cancelRound")}
          description={t("cancelScope", { number: 12, count: layouts.length })}
          languageSelector={<LanguageSwitcher />}
          variant="confirmation"
          onDismiss={() => setPrompt(null)}
          actions={(
            <>
              <Button label="keepRound" data-initial-focus onClick={() => setPrompt(null)} />
              <Button label="cancelRound" variant="danger" onClick={() => { setCancelled(true); setPrompt(null); }} />
            </>
          )}
        />
      )}
    </section>
  );
}

function EditableFixture({ label, initial, error }: { label: string; initial: readonly (number | null)[]; error?: string }) {
  const { t } = useLanguage();
  const [cells, setCells] = useState(() => cellsOf(initial));
  const [selection, setSelection] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const conflicts = new Set(cells.flatMap((cell, index) => (
    cell && cells.some((other, otherIndex) => otherIndex !== index && other?.number === cell.number) ? [index] : []
  )));
  const incomplete = cells.includes(null);

  return (
    <>
      <TableGrid label={label} cells={cells} conflicts={conflicts} onSelect={setSelection} />
      {error && <Status error>{error}</Status>}
      {!error && (
        <div className={styles.actions}>
          <Button variant="primary" label="saveTable" disabled={incomplete || conflicts.size > 0} disabledReason={incomplete ? "completeTable" : "duplicateCard"} onClick={() => setSaved(true)} />
        </div>
      )}
      {saved && <Status>{t("sampleSaved")}</Status>}
      {selection !== null && (
        <Dialog
          title={t("chooseCard")}
          description={t("cellPosition", { row: Math.floor(selection / 4) + 1, column: selection % 4 + 1 })}
          languageSelector={<LanguageSwitcher />}
          onDismiss={() => setSelection(null)}
        >
          <div className={styles.picker}>
            {pickerNumbers.map((number) => (
              <Button key={number} aria-label={t("card", { number })} onClick={() => {
                setCells((current) => current.map((cell, index) => index === selection ? { number } : cell));
                setSaved(false);
                setSelection(null);
              }}>{number}</Button>
            ))}
          </div>
        </Dialog>
      )}
    </>
  );
}

function Editors() {
  const { t } = useLanguage();
  const [name, setName] = useState("");

  return (
    <section id="editor" className={styles.section} aria-labelledby="editor-title">
      <h2 id="editor-title">{t("tableEditor")}</h2>
      <div className={styles.fixtureColumns}>
        <article className={styles.panel}>
          <h3>{t("emptyTable")}</h3>
          <p>{t("emptyHint")}</p>
          <EditableFixture label={t("emptyTable")} initial={Array(16).fill(null)} />
        </article>
        <article className={styles.panel}>
          <h3>{t("conflict")}</h3>
          <EditableFixture label={t("conflict")} initial={conflictCards} error={t("duplicateTable", { number: 3 })} />
          <TextInput label="tableName" value={name} onChange={(event) => setName(event.target.value)} error={name.trim() ? undefined : "nameError"} />
        </article>
      </div>
    </section>
  );
}

function PhotoReview() {
  const { t } = useLanguage();

  return (
    <section id="photo" className={styles.section} aria-labelledby="photo-title">
      <h2 id="photo-title">{t("photoReview")}</h2>
      <div className={styles.fixtureColumns}>
        <article className={styles.panel}>
          <figure>
            <div className={styles.photo} aria-hidden="true">
              <div className={styles.photoPaper}>
                {photoCards.map((number, index) => <span key={index}>{number ?? "?"}</span>)}
              </div>
            </div>
            <figcaption>{t("photoCaption")}</figcaption>
          </figure>
          <p>{t("photoDisclosure")}</p>
          <a className={styles.inlineLink} href="#editor">{t("manualEntry")}</a>
        </article>
        <article className={styles.panel}>
          <p>{t("photoInstructions")}</p>
          <EditableFixture label={t("photoReview")} initial={photoCards} />
        </article>
      </div>
    </section>
  );
}

function Results() {
  const { locale, t } = useLanguage();
  const results = [
    { id: 3, appearances: 500, wins: 264, ties: 91 },
    { id: 8, appearances: 500, wins: 236, ties: 91 },
    { id: 10, appearances: 0, wins: 0, ties: 0 },
  ];
  const metrics = [
    { heading: "oneFinisher", count: 409 },
    { heading: "twoFinishers", count: 91 },
    { heading: "moreFinishers", count: 0 },
  ] as const;
  const draws = [
    { heading: "minimum", value: 25 },
    { heading: "mean", value: 43.82 },
    { heading: "maximum", value: 52 },
  ] as const;
  function rate(count: number, appearances: number) {
    return appearances
      ? t("rate", { count, rate: formatPercent(locale, count / appearances) })
      : t("noAppearances");
  }

  return (
    <section id="results" className={styles.section} aria-labelledby="results-title">
      <h2 id="results-title">{t("results")}</h2>
      <div className={styles.panel}>
        <h3>{t("roundsCompared", { count: 500 })}</h3>
        <dl className={styles.metrics}>
          {metrics.map(({ heading, count }) => (
            <div key={heading}>
              <dt>{t(heading)}</dt><dd>{t("rate", { count, rate: formatPercent(locale, count / 500) })}</dd>
            </div>
          ))}
        </dl>
        <h3>{t("regularDraws")}</h3>
        <dl className={styles.metrics}>
          {draws.map(({ heading, value }) => (
            <div key={heading}><dt>{t(heading)}</dt><dd>{formatNumber(locale, value)}</dd></div>
          ))}
        </dl>
        <div className={styles.resultsScroll} tabIndex={0} role="region" aria-label={t("perTableResults")}>
          <table className={styles.resultTable}>
            <thead><tr>{(["tableColumn", "appearances", "wins", "ties"] as const).map((key) => <th key={key} scope="col">{t(key)}</th>)}</tr></thead>
            <tbody>
              {results.map(({ id, appearances, wins, ties }) => (
                <tr key={id}>
                  <th scope="row">{t("table", { number: id })}</th>
                  <td>{formatNumber(locale, appearances)}</td>
                  <td>{rate(wins, appearances)}</td>
                  <td>{rate(ties, appearances)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>{t("tiedPairs")}</h3>
        <p>{t("pairDetails", { pair: t("pair", { left: 3, right: 8 }), count: 91, cards: "8, 16" })}</p>
      </div>
    </section>
  );
}

function Recovery() {
  const { t } = useLanguage();
  const [recovered, setRecovered] = useState(false);

  return (
    <section id="status" className={styles.section} aria-labelledby="status-title">
      <h2 id="status-title">{t("status")}</h2>
      <div className={styles.fixtureColumns}>
        <div className={styles.panel}>
          <Status>{t("loading")}</Status>
          <div className={styles.actions}><Button variant="primary" pending="pendingSave" /></div>
        </div>
        <div className={styles.panel}>
          {recovered ? <Status>{t("recovered")}</Status> : <Status error>{t("failed")}</Status>}
          <div className={styles.actions}><Button label="retry" onClick={() => setRecovered(true)} /></div>
        </div>
      </div>
    </section>
  );
}

export function DesignReview() {
  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.main}`}>
      <ReviewLinks />
      <ReferenceRound />
      <Editors />
      <PhotoReview />
      <Results />
      <Recovery />
    </main>
  );
}
