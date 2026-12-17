"use client";

import { useEffect, useState, type ReactNode } from "react";
import { LanguageProvider, useLanguage } from "@/i18n/LanguageProvider";
import { openDatabase } from "@/storage/database";
import type { LoteriaDatabase } from "@/storage/schema";
import { StorageError } from "@/storage/transactions";
import { Button, Status } from "./Controls";
import styles from "./StorageBoundary.module.css";

type StorageState =
  | { phase: "opening" | "blocked" | "unavailable" | "stale" }
  | { phase: "ready"; database: LoteriaDatabase; created: boolean };

export function StorageBoundary({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StorageState>({ phase: "opening" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    let connection: LoteriaDatabase | undefined;

    function update(state: StorageState) {
      if (active) setState(state);
    }

    async function connect() {
      // Start after the effect's cleanup can cancel a discarded initial render.
      await Promise.resolve();
      if (!active) return;

      try {
        const { database, created } = await openDatabase({
          blocked: () => update({ phase: "blocked" }),
          stale: () => update({ phase: "stale" }),
          terminated: () => update({ phase: "unavailable" }),
        });
        if (!active) {
          database.close();
          return;
        }
        connection = database;
        setState({ phase: "ready", database, created });
      } catch (cause) {
        update({ phase: cause instanceof StorageError && cause.code === "stale" ? "stale" : "unavailable" });
      }
    }

    void connect();
    return () => {
      active = false;
      connection?.close();
    };
  }, [attempt]);

  function retryConnection() {
    setState({ phase: "opening" });
    setAttempt((previous) => previous + 1);
  }

  return (
    <LanguageProvider database={state.phase === "ready" ? state.database : null} opening={state.phase === "opening"}>
      <StorageContent state={state} onRetry={retryConnection}>{children}</StorageContent>
    </LanguageProvider>
  );
}

function StorageContent({ children, state, onRetry }: {
  children: ReactNode;
  state: StorageState;
  onRetry: () => void;
}) {
  const { ready, t } = useLanguage();

  return (
    <>
      {(!ready || state.phase !== "ready" || state.created) && (
        <div className="content-frame">
          <div className={styles.notice}>
            {state.phase === "blocked" && <Status error>{t("storageBlocked")}</Status>}
            {state.phase === "unavailable" && (
              <>
                <Status error>{t("storageUnavailable")}</Status>
                <Button label="storageRetry" onClick={onRetry} />
              </>
            )}
            {state.phase === "stale" && (
              <>
                <Status error>{t("storageStale")}</Status>
                <Button label="storageReload" onClick={() => window.location.reload()} />
              </>
            )}
            {(state.phase === "opening" || (!ready && state.phase === "ready")) && (
              <Status>{t("storageOpening")}</Status>
            )}
            {ready && state.phase === "ready" && state.created && <p>{t("storageFirstUse")}</p>}
          </div>
        </div>
      )}
      <div hidden={!ready}>{children}</div>
    </>
  );
}
