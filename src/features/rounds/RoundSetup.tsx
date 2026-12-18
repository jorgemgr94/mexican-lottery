"use client";

import { CardIllustration } from "@/components/CardFace";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CollectionLink } from "@/components/CollectionNavigation";
import { Button, Status } from "@/components/Controls";
import { useLocalDatabase } from "@/components/StorageBoundary";
import { TableSelector } from "@/components/TableSelector";
import { useLanguage } from "@/i18n/LanguageProvider";
import { readActiveRound, startRound } from "@/storage/activeRound";
import { listCards } from "@/storage/cards";
import type { LoteriaDatabase } from "@/storage/schema";
import { listTables } from "@/storage/tables";
import { useCardFaces, useCollectionResource } from "../collectionState";
import collectionStyles from "../collection.module.css";
import { RoundLoading } from "./RoundLoading";
import styles from "./Rounds.module.css";
import setupStyles from "./RoundSetup.module.css";

async function loadSetup(database: LoteriaDatabase) {
  const [active, tables, cards] = await Promise.all([
    readActiveRound(database),
    listTables(database),
    listCards(database),
  ]);
  return { active, tables, cards };
}

export function RoundSetup() {
  const { t } = useLanguage();
  const { resource, retry } = useCollectionResource(loadSetup);

  return (
    <main id="main-content" tabIndex={-1} className={`content-frame ${styles.page}`}>
      <div className={styles.heading}>
        <h1>{t("roundsTitle")}</h1>
        <CollectionLink className={collectionStyles.textLink} href="/rounds/history">
          {t("historyTitle")}
        </CollectionLink>
      </div>
      {resource.status === "ready" ? (
        <RoundSelection {...resource.data} reload={retry} />
      ) : (
        <RoundLoading error={resource.status === "error"} retry={retry} />
      )}
    </main>
  );
}

function RoundSelection({
  active,
  tables,
  cards,
  reload,
}: Awaited<ReturnType<typeof loadSetup>> & { reload: () => void }) {
  const { t } = useLanguage();
  const router = useRouter();
  const database = useLocalDatabase();
  const faces = useCardFaces(cards);
  const [selected, setSelected] = useState(new Set<number>());
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<"startRoundFailed" | "roundSelectionChanged">();
  const starting = useRef(false);
  const missing = Math.max(0, 2 - tables.length);

  async function start() {
    if (!database || starting.current || selected.size < 2) return;
    starting.current = true;
    setPending(true);
    setError(undefined);
    try {
      const result = await startRound(database, selected);
      if (result.status === "invalid-selection") setError("roundSelectionChanged");
      else router.push("/rounds/play");
    } catch {
      setError("startRoundFailed");
    } finally {
      starting.current = false;
      setPending(false);
    }
  }

  if (active)
    return (
      <section className={styles.panel}>
        <h2>{t("round", { number: active.roundNumber })}</h2>
        <p>
          {t("tablesInPlay", { count: active.participants.length })} ·{" "}
          {t("drawn", { count: active.drawn.length })}
        </p>
        <div className={styles.actions}>
          <CollectionLink className={collectionStyles.primaryLink} href="/rounds/play">
            {t("resumeRound")}
          </CollectionLink>
        </div>
      </section>
    );

  if (tables.length === 0)
    return (
      <section className={styles.welcome}>
        <div className={styles.welcomeCopy}>
          <p className={styles.eyebrow}>{t("welcomeEyebrow")}</p>
          <h2>{t("welcomeTitle")}</h2>
          <p>{t("welcomeHelp")}</p>
          <p className={styles.muted}>{t("startNeedsTables", { count: missing })}</p>
          <div className={styles.actions}>
            <CollectionLink className={collectionStyles.primaryLink} href="/tables/new/photo">
              {t("photoStart")}
            </CollectionLink>
            <CollectionLink
              className={collectionStyles.outlineLink}
              href="/tables/new"
              aria-label={t("addTable")}
            >
              {t("pickCards")}
            </CollectionLink>
          </div>
        </div>
        <div className={styles.fan} aria-hidden="true">
          {[23, 54, 1].map((number) => (
            <div key={number}>
              <CardIllustration number={number} />
            </div>
          ))}
        </div>
      </section>
    );

  return (
    <>
      <section className={setupStyles.toolbar}>
        <div className={setupStyles.info}>
          <p>{missing ? t("startNeedsTables", { count: missing }) : t("selectTablesToPlay")}</p>
          {tables.length > 0 && <Status>{t("selectedRoundTables", { count: selected.size })}</Status>}
        </div>
        <div className={styles.actions}>
          {missing > 0 && (
            <CollectionLink className={collectionStyles.primaryLink} href="/tables/new">
              {t("addTable")}
            </CollectionLink>
          )}
          {tables.length >= 2 && (
            <Button
              disabled={pending}
              onClick={() => setSelected(new Set(tables.slice(0, 54).map(({ id }) => id)))}
            >
              {t("selectAllTables", { count: Math.min(tables.length, 54) })}
            </Button>
          )}
          {tables.length >= 2 && (
            <Button
              variant="primary"
              label="startRound"
              pending={pending ? "startingRound" : undefined}
              disabled={selected.size < 2 || error === "roundSelectionChanged"}
              disabledReason={selected.size < 2 ? "selectAtLeastTwo" : undefined}
              onClick={() => void start()}
            />
          )}
        </div>
        {selected.size === 54 && <Status>{t("selectionLimit")}</Status>}
        {error && <Status error>{t(error)}</Status>}
        {error === "roundSelectionChanged" && (
          <div className={styles.actions}>
            <Button label="retry" onClick={reload} />
          </div>
        )}
      </section>
      {tables.length > 0 && (
        <div className={styles.selection}>
          <TableSelector
            tables={tables}
            cards={faces}
            selection={{
              selected,
              limit: 54,
              disabled: pending,
              onChange: (next) => {
                if (!starting.current) setSelected(next);
              },
            }}
          />
        </div>
      )}
    </>
  );
}
