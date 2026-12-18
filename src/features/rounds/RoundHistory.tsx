"use client";

import { tableDisplayName } from "@/domain/tableNames";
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
import { captureRoundNumbers, deleteRounds, listRounds } from "@/storage/roundHistory";
import type { LoteriaDatabase, RoundRecord } from "@/storage/schema";
import { useCardFaces, useCollectionResource } from "../collectionState";
import collectionStyles from "../collection.module.css";
import { RoundLoading } from "./RoundLoading";
import { RoundSummary } from "./RoundSummary";
import styles from "./Rounds.module.css";

async function loadHistory(database: LoteriaDatabase) {
  const [rounds, cards] = await Promise.all([listRounds(database), listCards(database)]);
  return { rounds, cards };
}

export function RoundHistory() {
  const { t } = useLanguage();
  const { resource, retry } = useCollectionResource(loadHistory);

  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.page}`}>
      <div className={styles.heading}>
        <h1>{t("historyTitle")}</h1>
        <CollectionLink className={collectionStyles.textLink} href="/rounds">{t("backToRounds")}</CollectionLink>
      </div>
      <HistoryTabs active="rounds" />
      <p className={styles.muted}>{t("storageFirstUse")}</p>
      {resource.status === "ready" ? <HistoryList {...resource.data} />
        : <RoundLoading error={resource.status === "error"} retry={retry} />}
    </main>
  );
}

type Deletion = { ids: number[]; scope: "one" | "all" };

function HistoryList({ rounds: initial, cards }: Awaited<ReturnType<typeof loadHistory>>) {
  const { locale, t } = useLanguage();
  const database = useLocalDatabase();
  const faces = useCardFaces(cards);
  const [rounds, setRounds] = useState(initial);
  const [summary, setSummary] = useState<RoundRecord>();
  const [deletion, setDeletion] = useState<Deletion>();
  const [failure, setFailure] = useState<"capture" | "delete" | "missing">();
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const focusTarget = useRef<HTMLDivElement>(null);

  function endRequest() {
    working.current = false;
    setBusy(false);
  }

  async function confirm(number?: number) {
    if (!database || working.current) return;
    working.current = true;
    setBusy(true);
    setFailure(undefined);
    try {
      const ids = await captureRoundNumbers(database, number);
      if (ids.length) setDeletion({ ids, scope: number === undefined ? "all" : "one" });
      else {
        setFailure("missing");
        setRounds(await listRounds(database));
      }
    } catch {
      setFailure("capture");
    } finally {
      endRequest();
    }
  }

  async function remove() {
    if (!database || !deletion || working.current) return;
    working.current = true;
    setBusy(true);
    setFailure(undefined);
    try {
      await deleteRounds(database, deletion.ids);
    } catch {
      setFailure("delete");
      endRequest();
      return;
    }

    const deleted = new Set(deletion.ids);
    setDeletion(undefined);
    setRounds((previous) => previous.filter((round) => !deleted.has(round.roundNumber)));
    requestAnimationFrame(() => focusTarget.current?.focus());
    try {
      setRounds(await listRounds(database));
    } catch {
      setFailure("capture");
    } finally {
      endRequest();
    }
  }

  async function reload() {
    if (!database || working.current) return;
    working.current = true;
    setBusy(true);
    try {
      setRounds(await listRounds(database));
      setFailure(undefined);
    } catch {
      setFailure("capture");
    } finally {
      endRequest();
    }
  }

  const deleteLabel = deletion?.scope === "all" ? "deleteAllRounds" : "deleteRound";

  return (
    <div className={styles.stack} tabIndex={-1} ref={focusTarget}>
      {failure === "capture" && (
        <div className={styles.actions}><Status error>{t("roundsLoadFailed")}</Status>
          <Button label="retry" aria-disabled={busy || undefined} onClick={() => void reload()} /></div>
      )}
      {failure === "missing" && <Status error>{t("missingRoundHistory")}</Status>}
      {rounds.length > 0 ? (
        <>
          <div className={styles.actions}>
            <Button variant="text" className={styles.cancel} label="deleteAllRounds" aria-disabled={busy || undefined} onClick={(event) => {
              event.currentTarget.focus();
              void confirm();
            }} />
          </div>
          <ul className={styles.historyList} aria-label={t("historyTitle")} role="list">
            {rounds.map((round) => (
              <li key={round.roundNumber} className={`${styles.panel} ${styles.historyItem}`}>
                <div>
                  <h2>{t("round", { number: round.roundNumber })}</h2>
                  <p>{round.participants.find((table) => table.id === round.winnerId)?.name ? t("namedWinner", { table: round.participants.find((table) => table.id === round.winnerId)!.name! }) : t("winner", { number: round.winnerId })}</p>
                  {round.finishers.length > 1 && <p className={styles.sharedFinishLine}>{t("sharedFinishers", {
                    tables: new Intl.ListFormat(locale).format(round.finishers.map((number) => tableDisplayName(round.participants.find((item) => item.id === number) ?? { id: number }, t("table", { number })))),
                  })}</p>}
                  <p>
                    <time dateTime={round.finishedAt}>{formatDate(locale, round.finishedAt) + " · " + new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit" }).format(new Date(round.finishedAt))}</time>
                    {" · "}{t("roundSnapshotCount", { count: round.participants.length })}
                    {" · "}{t("drawn", { count: round.drawn.length })}
                  </p>
                </div>
                <span className={styles.actions}>
                  <Button aria-disabled={busy || undefined} onClick={(event) => {
                    if (!working.current) { event.currentTarget.focus(); setSummary(round); }
                  }}>
                    {t("viewRound", { number: round.roundNumber })}
                  </Button>
                  <Button className={styles.cancel} variant="text" aria-disabled={busy || undefined} onClick={(event) => {
                    event.currentTarget.focus();
                    void confirm(round.roundNumber);
                  }}>{t("deleteRoundNumber", { number: round.roundNumber })}</Button>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : <p>{t("noFinishedRounds")}</p>}
      {summary && <RoundSummary round={summary} cards={faces} onDismiss={() => setSummary(undefined)} />}
      {deletion && (
        <Dialog variant="confirmation" title={t(deleteLabel)} description={
          deletion.scope === "all" ? t("deleteAllRoundScope", { count: deletion.ids.length })
            : t("deleteRoundScope", { number: deletion.ids[0] })
        } languageSelector={<LanguageSwitcher />} onDismiss={() => {
          if (!working.current) { setDeletion(undefined); setFailure(undefined); }
        }} actions={<>
          <Button label="keepRoundHistory" data-initial-focus disabled={busy} onClick={() => {
            setDeletion(undefined);
            setFailure(undefined);
          }} />
          <Button variant="danger" label={deleteLabel} pending={busy ? "deletingRoundHistory" : undefined} onClick={() => void remove()} />
        </>}>
          {failure === "delete" && <Status error>{t("deleteRoundHistoryFailed")}</Status>}
        </Dialog>
      )}
    </div>
  );
}
