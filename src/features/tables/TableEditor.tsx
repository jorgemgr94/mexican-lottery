"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CardChoices } from "@/components/CardChoices";
import { CardPicker } from "@/components/CardPicker";
import { CollectionLink, useDraftGuard } from "@/components/CollectionNavigation";
import { Button, Status } from "@/components/Controls";
import { Dialog } from "@/components/Dialog";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLocalDatabase } from "@/components/StorageBoundary";
import { TableGrid } from "@/components/TableGrid";
import { tableSize, validateLayout } from "@/domain/collection";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { MessageKey } from "@/i18n/messages";
import type { CardRecord, TableRecord } from "@/storage/schema";
import { createTable, deleteTable, updateTable } from "@/storage/tables";
import { isQuotaError, useCardFaces } from "../collectionState";
import styles from "../collection.module.css";
import { PhotoPrefill } from "./PhotoPrefill";

type Cells = (number | null)[];
type Draft = { cells: Cells; baseline: TableRecord | undefined; fromPhoto?: boolean };
type Prompt = { kind: "discard"; leave: () => void } | { kind: "delete"; table: TableRecord };
type Feedback = { key: MessageKey; error?: boolean; number?: number };

const drafts = new Map<string, Draft>();

export function TableEditor({ initial, cards, startWithPhoto = false }: {
  initial?: TableRecord;
  cards: readonly CardRecord[];
  startWithPhoto?: boolean;
}) {
  const key = initial ? String(initial.id) : "new";
  const [{ cells, baseline, fromPhoto }, setDraft] = useState<Draft>(() => drafts.get(key) ?? {
    cells: initial ? [...initial.cells] : Array<null>(tableSize).fill(null),
    baseline: initial,
  });
  const [undo, setUndo] = useState<Cells[]>([]);
  const [reference, setReference] = useState<string>();
  const referenceUrl = useRef<string | undefined>(undefined);
  const [photoOpen, setPhotoOpen] = useState(startWithPhoto);
  const [picker, setPicker] = useState<number>();
  const [submitted, setSubmitted] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>();
  const [latest, setLatest] = useState<TableRecord>();
  const [comparison, setComparison] = useState<TableRecord>();
  const [missing, setMissing] = useState(false);
  const [prompt, setPrompt] = useState<Prompt>();
  const [pending, setPending] = useState<"save" | "delete">();
  const writing = useRef(false);
  const grid = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const database = useLocalDatabase();
  const { t } = useLanguage();
  const faces = useCardFaces(cards);
  const filled = cells.filter((number) => number !== null).length;
  const dirty = cells.some((cell, index) => cell !== (baseline?.cells[index] ?? null));
  const validated = validateLayout(cells);
  const issues = validated.ok ? {} : Object.fromEntries(
    Object.entries(validated.issues).filter(([, issue]) => submitted || fromPhoto || issue !== "missing"),
  );

  useEffect(() => {
    // Keep the draft if browser history returns to this route in the same tab.
    if (dirty) drafts.set(key, { cells, baseline, fromPhoto });
    else drafts.delete(key);
  }, [baseline, cells, dirty, fromPhoto, key]);

  const confirmLeave = useCallback((leave: () => void) => {
    if (!writing.current) setPrompt({ kind: "discard", leave });
  }, []);
  useDraftGuard(dirty, confirmLeave);

  function closePhoto() {
    setPhotoOpen(false);
  }

  function reviewCells() {
    requestAnimationFrame(() => grid.current?.querySelector("button")?.focus());
  }

  useEffect(() => () => { if (referenceUrl.current) URL.revokeObjectURL(referenceUrl.current); }, []);

  function quickChoose(number: number) {
    const destination = cells.findIndex((cell) => cell === null);
    if (destination < 0 || writing.current) return;
    setUndo((previous) => [...previous, [...cells]]);
    setDraft((draft) => ({ ...draft, cells: draft.cells.map((value, index) => index === destination ? number : value) }));
    setFeedback(undefined);
  }

  function applySuggestion(suggestions: Cells, photo?: Blob) {
    setUndo([]);
    if (photo) {
      if (referenceUrl.current) URL.revokeObjectURL(referenceUrl.current);
      referenceUrl.current = URL.createObjectURL(photo);
      setReference(referenceUrl.current);
    }
    setDraft({ baseline, cells: suggestions, fromPhoto: true });
    setSubmitted(false);
    setFeedback({ key: "photoReview" });
    closePhoto();
    reviewCells();
  }

  function select(number: number) {
    setUndo((previous) => [...previous, [...cells]]);
    setDraft((draft) => ({ ...draft, cells: draft.cells.map((value, index) => index === picker ? number : value) }));
    setPicker(undefined);
    setFeedback(undefined);
  }

  function showMissing() {
    setMissing(true);
    setFeedback({ key: "tableMissing", error: true });
  }

  async function save() {
    if (writing.current || missing || latest) return;
    closePhoto();
    setSubmitted(true);
    if (!validated.ok) {
      setFeedback({ key: "cellsInvalid", error: true });
      const first = Number(Object.keys(validated.issues)[0]);
      grid.current?.querySelectorAll<HTMLButtonElement>("button")[first]?.focus();
      return;
    }
    if (!database) {
      setFeedback({ key: "collectionSaveFailed", error: true });
      return;
    }

    writing.current = true;
    setPending("save");
    setFeedback(undefined);
    try {
      const result = baseline
        ? await updateTable(database, baseline.id, baseline.revision, cells)
        : await createTable(database, cells);

      switch (result.status) {
        case "saved":
          setUndo([]);
          setDraft({ baseline: result.table, cells: [...result.table.cells] });
          setComparison(undefined);
          setFeedback({ key: "tableSaved" });
          if (!initial) {
            drafts.delete(key);
            router.replace(`/tables/${result.table.id}`);
          }
          break;
        case "duplicate":
          setFeedback({ key: "tableDuplicate", error: true, number: result.id });
          break;
        case "stale":
          setLatest(result.table);
          break;
        case "missing":
          showMissing();
          break;
        case "invalid":
          setFeedback({ key: "cellsInvalid", error: true });
          break;
      }
    } catch (cause) {
      setFeedback({ key: isQuotaError(cause) ? "collectionQuota" : "collectionSaveFailed", error: true });
    } finally {
      writing.current = false;
      setPending(undefined);
    }
  }

  async function remove(table: TableRecord) {
    if (writing.current) return;
    if (!database) {
      setPrompt(undefined);
      setFeedback({ key: "collectionDeleteFailed", error: true });
      return;
    }
    writing.current = true;
    setPending("delete");
    setFeedback(undefined);
    try {
      const result = await deleteTable(database, table.id, table.revision);
      if (result.status === "deleted") {
        drafts.delete(key);
        setDraft({ baseline, cells: baseline ? [...baseline.cells] : Array<null>(tableSize).fill(null) });
        router.replace("/tables");
      } else if (result.status === "stale") {
        setLatest(result.table);
      } else {
        showMissing();
      }
    } catch (cause) {
      setFeedback({ key: isQuotaError(cause) ? "collectionQuota" : "collectionDeleteFailed", error: true });
    } finally {
      writing.current = false;
      setPending(undefined);
      setPrompt(undefined);
    }
  }

  function loadLatest() {
    if (!latest) return;
    closePhoto();
    setDraft({ baseline: latest, cells: dirty ? cells : [...latest.cells], fromPhoto: dirty && fromPhoto });
    setComparison(dirty ? latest : undefined);
    setLatest(undefined);
    setFeedback({ key: "draftRebased" });
  }

  function displayCells(numbers: Cells) {
    return numbers.map((number) => number === null ? null : faces.get(number) ?? { number });
  }

  const deleteScope = prompt?.kind === "delete" ? t("deleteTableScope", { number: prompt.table.id }) : undefined;

  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.page}`}>
      <CollectionLink className={styles.textLink} href="/tables">{t("backToTables")}</CollectionLink>
      <div className={styles.heading}>
        <h1>{baseline ? (baseline.name ? t("editNamedTable", { table: baseline.name }) : t("editTable", { number: baseline.id })) : t("emptyTable")}</h1>
        <p>{t("emptyHint")}</p>
      </div>
      <div className={`${styles.editorWorkspace} ${photoOpen ? styles.photoWorkspace : ""}`}>
      <aside className={styles.entryTools}>
      {photoOpen ? (
        <PhotoPrefill hasDraft={filled > 0} onApply={applySuggestion}
          onManual={() => { closePhoto(); reviewCells(); }} />
      ) : (
        <div className={styles.actions}>
          <Button label="photoStart" disabled={pending !== undefined || missing || latest !== undefined}
            onClick={() => setPhotoOpen(true)} />
        </div>
      )}
      {reference && !photoOpen && <figure className={styles.reference}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={reference} alt={t("photoReference")} />
        <figcaption>{t("photoReference")}</figcaption>
        <p role="status">{t("reviewIssueCount", { count: Object.keys(issues).length })}</p>
      </figure>}
      {!photoOpen && <>
        <div className={styles.headingRow}>
          <p role="status">{filled === 16 ? t("allCellsFilled") : `${t("nextCell")} · ${t("cellPosition", { row: Math.floor(cells.indexOf(null) / 4) + 1, column: cells.indexOf(null) % 4 + 1 })}`}</p>
          <Button label="undoCard" disabled={!undo.length || pending !== undefined} onClick={() => {
            const previous = undo.at(-1);
            if (previous) { setDraft((draft) => ({ ...draft, cells: previous })); setUndo((history) => history.slice(0, -1)); }
          }} />
        </div>
        <CardChoices cards={faces} used={new Set(cells.filter((cell): cell is number => cell !== null))}
          onChoose={quickChoose} disabled={filled === 16 || pending !== undefined || missing || Boolean(latest)} />
      </>}
      </aside>
      <div className={`${styles.panel} ${styles.tableEditor}`}>
        <Status>{t("tableProgress", { count: filled })}</Status>
        <div ref={grid}>
          <TableGrid label={t("tableLayout")} cells={displayCells(cells)} issues={issues}
            onSelect={(index) => {
              if (!writing.current) {
                closePhoto();
                setPicker(index);
              }
            }} />
        </div>
        {feedback && <Status error={feedback.error}>
          {t(feedback.key, feedback.number === undefined ? undefined : { number: feedback.number })}
        </Status>}
        {latest && (
          <div className={styles.fields}>
            <Status error>{t("tableChanged", { number: latest.id })}</Status>
            <div className={styles.actions}><Button label="loadLatest" onClick={loadLatest} /></div>
          </div>
        )}
        {comparison && (
          <details>
            <summary className={styles.textLink}>{t("latestTable")}</summary>
            <TableGrid label={t("latestTable")} cells={displayCells(comparison.cells)} />
          </details>
        )}
        <div className={styles.actions}>
          <Button variant="primary" label="saveTable" pending={pending === "save" ? "pendingSave" : undefined}
            disabled={missing || latest !== undefined || (baseline !== undefined && !dirty) || pending === "delete"}
            onClick={() => void save()} />
          {baseline && <Button label="deleteTable" variant="danger" disabled={missing || latest !== undefined || pending !== undefined}
            onClick={(event) => { closePhoto(); event.currentTarget.focus(); setPrompt({ kind: "delete", table: baseline }); }} />}
        </div>
      </div>
      </div>
      {baseline && !dirty && <div className={styles.savedNext}>
        <div className={styles.actions}>
          <CollectionLink className={styles.primaryLink} href="/tables/new">{t("addAnotherTable")}</CollectionLink>
          <CollectionLink className={styles.outlineLink} href="/rounds">{t("readyToPlay")}</CollectionLink>
        </div>
      </div>}
      {picker !== undefined && (
        <CardPicker cards={faces} used={new Set(cells.filter((cell): cell is number => cell !== null))}
          position={picker} current={cells[picker]}
          onChoose={select} onDismiss={() => setPicker(undefined)} />
      )}
      {prompt?.kind === "discard" && (
        <Dialog variant="confirmation" title={t("discardChanges")} description={t("discardTableScope")}
          languageSelector={<LanguageSwitcher />} onDismiss={() => setPrompt(undefined)}
          actions={<>
            <Button data-initial-focus label="keepEditing" onClick={() => setPrompt(undefined)} />
            <Button variant="danger" label="discardChanges" onClick={() => {
              drafts.delete(key);
              setDraft({ baseline, cells: baseline ? [...baseline.cells] : Array<null>(tableSize).fill(null) });
              setPrompt(undefined);
              prompt.leave();
            }} />
          </>}
        />
      )}
      {prompt?.kind === "delete" && (
        <Dialog variant="confirmation" title={t("deleteTable")}
          description={dirty ? `${deleteScope} ${t("deleteUnsaved")}` : deleteScope}
          languageSelector={<LanguageSwitcher />} onDismiss={() => { if (!writing.current) setPrompt(undefined); }}
          actions={<>
            <Button data-initial-focus label="keepTable" disabled={pending === "delete"} onClick={() => setPrompt(undefined)} />
            <Button variant="danger" label="deleteTable" pending={pending === "delete" ? "deletingTable" : undefined}
              onClick={() => void remove(prompt.table)} />
          </>}
        />
      )}
    </main>
  );
}
