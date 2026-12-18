"use client";

import { HistoryTabs } from "@/components/HistoryTabs";
import { useRef, useState } from "react";
import { CollectionLink } from "@/components/CollectionNavigation";
import { Button, Status } from "@/components/Controls";
import { Dialog } from "@/components/Dialog";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLocalDatabase } from "@/components/StorageBoundary";
import { formatDate } from "@/i18n/format";
import { useLanguage } from "@/i18n/LanguageProvider";
import { listCards } from "@/storage/cards";
import type { LoteriaDatabase, SimulationRecord } from "@/storage/schema";
import { captureSimulationIds, deleteSimulations, listSimulations } from "@/storage/simulations";
import { useCardFaces, useCollectionResource } from "../collectionState";
import collectionStyles from "../collection.module.css";
import { Results } from "./Results";
import styles from "./Simulations.module.css";

async function loadHistory(database: LoteriaDatabase) {
  const [records, cards] = await Promise.all([listSimulations(database), listCards(database)]);
  return { records, cards };
}

export function SimulationHistory() {
  const { t } = useLanguage();
  const { resource, retry } = useCollectionResource(loadHistory);
  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.page}`}>
      <div className={styles.heading}>
        <h1>{t("simulationHistoryTitle")}</h1>
        <CollectionLink className={collectionStyles.textLink} href="/simulations">{t("backToSimulations")}</CollectionLink>
      </div>
      <HistoryTabs active="simulations" />
      <p className={styles.muted}>{t("storageFirstUse")}</p>
      {resource.status === "ready" ? <HistoryList {...resource.data} /> : resource.status === "loading"
        ? <Status>{t("simulationsLoading")}</Status>
        : <div className={styles.actions}><Status error>{t("simulationsLoadFailed")}</Status>
          <Button label="retry" onClick={retry} /></div>}
    </main>
  );
}

function HistoryList({ records: initial, cards }: Awaited<ReturnType<typeof loadHistory>>) {
  const { locale, t } = useLanguage();
  const database = useLocalDatabase();
  const faces = useCardFaces(cards);
  const [records, setRecords] = useState(initial);
  const [opened, setOpened] = useState<SimulationRecord>();
  const [prompt, setPrompt] = useState<{ ids: string[]; record?: SimulationRecord }>();
  const [failure, setFailure] = useState<"list" | "delete" | "missing">();
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const focusTarget = useRef<HTMLDivElement>(null);

  async function update(action: (database: LoteriaDatabase) => Promise<void>, error: "list" | "delete") {
    if (!database || working.current) return;
    working.current = true;
    setBusy(true);
    setFailure(undefined);
    try {
      await action(database);
    } catch {
      setFailure(error);
    } finally {
      setBusy(false);
      working.current = false;
    }
  }

  function capture(record?: SimulationRecord) {
    void update(async (db) => {
      const ids = await captureSimulationIds(db, record?.id);
      if (ids.length) setPrompt({ ids, record });
      else {
        setRecords(await listSimulations(db));
        setFailure("missing");
      }
    }, "list");
  }

  function remove() {
    if (!prompt) return;
    void update(async (db) => {
      await deleteSimulations(db, prompt.ids);
      const deleted = new Set(prompt.ids);
      setPrompt(undefined);
      setRecords((previous) => previous.filter((record) => !deleted.has(record.id)));
      requestAnimationFrame(() => focusTarget.current?.focus());
      try {
        setRecords(await listSimulations(db));
      } catch {
        setFailure("list");
      }
    }, "delete");
  }

  function dismiss() {
    if (working.current) return;
    setPrompt(undefined);
    setFailure(undefined);
  }

  const deleteLabel = prompt?.record ? "deleteComparison" : "deleteAllComparisons";
  return (
    <div className={styles.stack} tabIndex={-1} ref={focusTarget}>
      {failure === "missing" && <Status error>{t("missingComparison")}</Status>}
      {failure === "list" && (
        <div className={styles.actions}>
          <Status error>{t("simulationHistoryError")}</Status>
          <Button label="retry" aria-disabled={busy || undefined}
            onClick={() => void update(async (db) => setRecords(await listSimulations(db)), "list")} />
        </div>
      )}
      {records.length ? (
        <>
          <div className={styles.actions}>
            <Button label="deleteAllComparisons" variant="text" className={styles.cancel} aria-disabled={busy || undefined}
              onClick={(event) => { event.currentTarget.focus(); capture(); }} />
          </div>
          <ul className={styles.history} role="list" aria-label={t("simulationHistoryTitle")}>
            {records.map((record) => (
              <li key={record.id} className={`${styles.panel} ${styles.historyItem}`}>
                <div>
                  <h2>{t("roundsCompared", { count: record.settings.rounds })}</h2>
                  <p className={styles.muted}>{t("comparisonSavedOn", { date: formatDate(locale, record.savedAt) + " · " + new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(new Date(record.savedAt)) })}
                    {" · "}{t(record.settings.mode === "fixed" ? "fixedGroup" : "randomSampling")}</p>
                </div>
                <div className={styles.actions}>
                  <Button label="viewComparison" aria-disabled={busy || undefined} onClick={(event) => {
                    if (!working.current) { event.currentTarget.focus(); setOpened(record); }
                  }} />
                  <Button variant="text" className={styles.cancel} label="deleteComparison" aria-disabled={busy || undefined}
                    onClick={(event) => { event.currentTarget.focus(); capture(record); }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : <p>{t("noSavedSimulations")}</p>}
      {opened && (
        <Dialog variant="result" title={t("viewComparison")} languageSelector={<LanguageSwitcher />} onDismiss={() => setOpened(undefined)}>
          <Results comparison={opened} cards={faces} />
        </Dialog>
      )}
      {prompt && (
        <Dialog variant="confirmation" title={t(deleteLabel)}
          description={prompt.record ? t("deleteComparisonScope", {
            date: formatDate(locale, prompt.record.savedAt), count: prompt.record.settings.rounds,
          }) : t("deleteAllComparisonScope", { count: prompt.ids.length })}
          languageSelector={<LanguageSwitcher />} onDismiss={dismiss} actions={<>
            <Button data-initial-focus label="keepComparison" disabled={busy} onClick={dismiss} />
            <Button label={deleteLabel} variant="danger" pending={busy ? "deletingComparisons" : undefined} onClick={remove} />
          </>}>
          {failure === "delete" && <Status error>{t("simulationHistoryError")}</Status>}
        </Dialog>
      )}
    </div>
  );
}
