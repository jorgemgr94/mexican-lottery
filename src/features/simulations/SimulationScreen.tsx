"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { CollectionLink, useDraftGuard } from "@/components/CollectionNavigation";
import { Button, Status, TextInput } from "@/components/Controls";
import { Dialog } from "@/components/Dialog";
import { useLocalDatabase } from "@/components/StorageBoundary";
import { TableSelector } from "@/components/TableSelector";
import { makeSimulationConfig, maxGroupSize, maxSimulationRounds, validGroupSize, validRoundCount } from "@/domain/simulationSettings";
import { useLanguage } from "@/i18n/LanguageProvider";
import { listCards } from "@/storage/cards";
import type { LoteriaDatabase } from "@/storage/schema";
import { listTables } from "@/storage/tables";
import { useCardFaces, useCollectionResource } from "../collectionState";
import collectionStyles from "../collection.module.css";
import { Results } from "./Results";
import styles from "./Simulations.module.css";
import { useSimulation } from "./useSimulation";

async function loadSetup(database: LoteriaDatabase) {
  const [tables, cards] = await Promise.all([listTables(database), listCards(database)]);
  return { tables, cards };
}

const errors = {
  INVALID_SETTINGS: "simulationInvalidSettings", INVALID_TABLES: "simulationInvalidTables",
  RUN_FAILED: "simulationFailed",
} as const;

export function SimulationScreen() {
  const { t } = useLanguage();
  const { resource, retry } = useCollectionResource(loadSetup);
  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.page}`}>
      <div className={styles.heading}>
        <h1>{t("simulationsTitle")}</h1>
        <CollectionLink href="/simulations/history" className={collectionStyles.textLink}>{t("simulationHistoryTitle")}</CollectionLink>
      </div>
      {resource.status === "ready" ? <SimulationSetup {...resource.data} reload={retry} /> : resource.status === "loading"
        ? <Status>{t("simulationsLoading")}</Status>
        : <div className={styles.actions}><Status error>{t("simulationsLoadFailed")}</Status>
          <Button label="retry" onClick={retry} /></div>}
    </main>
  );
}

function SimulationSetup({ tables, cards, reload }: Awaited<ReturnType<typeof loadSetup>> & { reload: () => void }) {
  const database = useLocalDatabase();
  const { t } = useLanguage();
  const faces = useCardFaces(cards);
  const { state, start, discard, save } = useSimulation(database);
  const modeName = useId();
  const [mode, setMode] = useState<"fixed" | "random">("fixed");
  const [roundInput, setRoundInput] = useState("1000");
  const [sizeInput, setSizeInput] = useState("2");
  const [selected, setSelected] = useState(new Set<number>());
  const [validating, setValidating] = useState(false);
  const [setupError, setSetupError] = useState<"INVALID_SETTINGS" | "INVALID_TABLES" | "RUN_FAILED">();
  const [pending, setPending] = useState(false);
  const [prompt, setPrompt] = useState<{ leave?: () => void; running: boolean }>();
  const preparing = useRef(false);
  const attempts = useRef<HTMLDivElement>(null);
  const roundField = useRef<HTMLInputElement>(null);
  const groupField = useRef<HTMLInputElement>(null);

  const running = state.phase === "running";
  const result = state.phase === "result";
  const unsaved = result && !state.saved;
  const saving = result && state.saving;
  const missing = Math.max(0, 2 - tables.length);
  const currentRounds = Number(roundInput);
  const requestedSize = mode === "fixed" ? selected.size : Number(sizeInput);
  const invalidRounds = !validRoundCount(currentRounds);
  const invalidGroup = !validGroupSize(requestedSize) || requestedSize > tables.length;
  const busy = pending || running;

  useEffect(() => () => { preparing.current = false; }, []);
  useEffect(() => { if (result) attempts.current?.focus(); }, [result]);

  const guard = useCallback((leave: () => void) => {
    if (!saving) setPrompt({ leave, running });
  }, [running, saving]);
  useDraftGuard(running || unsaved, guard);

  async function submit() {
    if (!database || running || preparing.current || missing) return;
    setValidating(true);
    setSetupError(undefined);
    if (invalidRounds || invalidGroup) {
      if (invalidRounds) roundField.current?.focus();
      else if (mode === "random") groupField.current?.focus();
      else setSetupError("INVALID_SETTINGS");
      return;
    }
    preparing.current = true;
    setPending(true);

    try {
      const savedTables = await listTables(database);
      if (!preparing.current) return;
      const eligible = mode === "random" ? savedTables : savedTables.filter(({ id }) => selected.has(id));
      if (eligible.length < requestedSize) {
        setSetupError("INVALID_TABLES");
        return;
      }
      const config = makeSimulationConfig({ mode, rounds: currentRounds, groupSize: requestedSize }, eligible);
      if (config.ok) start(config.value);
      else setSetupError(config.code);
    } catch {
      if (preparing.current) setSetupError("RUN_FAILED");
    } finally {
      if (preparing.current) {
        preparing.current = false;
        setPending(false);
      }
    }
  }

  const problem = setupError ?? (state.phase === "setup" ? state.error : undefined);

  return (
    <>
      {running && (
        <section className={styles.progress}>
          <h2>{t("simulationProgressName")}</h2>
          <progress value={state.completed} max={state.total} aria-label={t("simulationProgressName")} />
          <Status>{t("simulationProgressCount", { completed: state.completed, total: state.total })}</Status>
          <p className={styles.muted}>{t("roundInProgressNotice")}</p>
          <div className={styles.actions}>
            <Button label="cancelSimulation" onClick={(event) => {
              event.currentTarget.focus();
              setPrompt({ running: true });
            }} />
          </div>
        </section>
      )}
      {result ? (
        <div className={styles.stack} tabIndex={-1} ref={attempts}>
          {!state.saved && <p className={styles.unsaved}>{t("unsavedComparison")}</p>}
          <Results comparison={state.comparison} cards={faces} actions={
            <div className={styles.actions}>
              {!state.saved && <Button label="saveComparison" variant="primary"
                pending={saving ? "savingComparison" : undefined} onClick={() => void save()} />}
              <Button label="anotherSimulation" disabled={saving} onClick={(event) => {
                if (state.saved) discard();
                else { event.currentTarget.focus(); setPrompt({ running: false }); }
              }} />
              {state.saveFailed && <Status error>{t("simulationSaveFailed")}</Status>}
              {state.saved && <Status>{t("comparisonSaved")}</Status>}
            </div>
          } />
        </div>
      ) : (
        <>
          <p className={styles.guide}>{t("simulationGuide")}</p>
          <form className={styles.panel} noValidate onSubmit={(event) => { event.preventDefault(); void submit(); }}>
            {missing > 0 && (
              <div className={styles.stack}>
                <p>{t("simulationNeedTables", { count: missing })}</p>
                <div className={styles.actions}>
                  <CollectionLink href="/tables/new" className={collectionStyles.primaryLink}>{t("addTable")}</CollectionLink>
                </div>
              </div>
            )}
            <fieldset className={styles.fieldset} disabled={busy}>
              <legend>{t("simulationMode")}</legend>
              <div className={styles.actions}>
                <label className={styles.option}>
                  <input type="radio" name={modeName} checked={mode === "fixed"} onChange={() => setMode("fixed")} />
                  {t("fixedGroup")}
                </label>
                <label className={styles.option}>
                  <input type="radio" name={modeName} checked={mode === "random"} onChange={() => setMode("random")} />
                  {t("randomSampling")}
                </label>
              </div>
            </fieldset>
            <p className={styles.muted}>{t(mode === "fixed" ? "fixedSelectionHelp" : "randomSelectionHelp")}</p>
            <div className={styles.formRow}>
              <TextInput inputRef={roundField} label="simulationRounds" type="number" inputMode="numeric"
                min={1} max={maxSimulationRounds} step={1} value={roundInput} disabled={busy}
                error={validating && invalidRounds ? "simulationRoundLimit" : undefined}
                onChange={(event) => { setRoundInput(event.target.value); setSetupError(undefined); }} />
              {mode === "random" && (
                <TextInput inputRef={groupField} label="simulationGroupSize" type="number" inputMode="numeric"
                  min={2} max={Math.min(maxGroupSize, tables.length)} step={1} value={sizeInput} disabled={busy}
                  error={validating && invalidGroup ? "simulationGroupLimit" : undefined}
                  onChange={(event) => { setSizeInput(event.target.value); setSetupError(undefined); }} />
              )}
            </div>
            {mode === "fixed" && tables.length > 0 && <div className={styles.actions}>
              <Button disabled={busy} onClick={() => {
                setSelected(new Set(tables.slice(0, maxGroupSize).map(({ id }) => id)));
                setSetupError(undefined);
              }}>{t("selectAllTables", { count: Math.min(tables.length, maxGroupSize) })}</Button>
            </div>}
            <p>{mode === "fixed" ? t("selectedRoundTables", { count: selected.size })
              : t("simulationPoolCount", { count: tables.length })}</p>
            {problem && <Status error>{t(errors[problem])}</Status>}
            <div className={styles.actions}>
              <Button type="submit" label="runSimulation" variant="primary"
                disabled={missing > 0 || running}
                pending={pending ? "preparingSimulation" : undefined} />
              {problem === "INVALID_TABLES" && <Button label="retry" onClick={reload} />}
            </div>
          </form>
          {tables.length > 0 && (
            <div className={styles.pool} role="region" aria-label={t("eligibleSimulationTables")}>
              <TableSelector tables={tables} cards={faces} readOnly selection={mode === "fixed" ? {
                selected, onChange: (next) => { setSelected(next); setSetupError(undefined); }, limit: maxGroupSize, disabled: busy,
              } : undefined} />
            </div>
          )}
        </>
      )}
      {prompt && (
        <Dialog variant="confirmation" title={t(prompt.running ? "cancelSimulation" : "discardComparison")}
          description={t(prompt.running ? "discardRunScope" : "unsavedSimulationScope")}
          onDismiss={() => setPrompt(undefined)} actions={<>
            <Button data-initial-focus label={prompt.running ? "keepSimulation" : "keepComparison"} onClick={() => setPrompt(undefined)} />
            <Button variant="danger" label={prompt.running ? "cancelSimulation" : "discardComparison"} onClick={() => {
              discard();
              setPrompt(undefined);
              prompt.leave?.();
            }} />
          </>} />
      )}
    </>
  );
}
