"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { LanguageProvider, useLanguage } from "@/i18n/LanguageProvider";
import { installStarterTables } from "@/storage/starterTables";
import { openDatabase } from "@/storage/database";
import type { LoteriaDatabase } from "@/storage/schema";
import { StorageError } from "@/storage/transactions";
import { Button, Status } from "./Controls";
import styles from "./StorageBoundary.module.css";

type StorageState =
  | { phase: "opening" | "blocked" | "unavailable" | "stale" }
  | { phase: "ready"; database: LoteriaDatabase; created: boolean };

const DatabaseContext = createContext<LoteriaDatabase | null>(null);

export function useLocalDatabase() {
  return useContext(DatabaseContext);
}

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
        await installStarterTables(database);
        if (!active) {
          database.close();
          return;
        }
        setState({ phase: "ready", database, created });
      } catch (cause) {
        connection?.close();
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

  const database = state.phase === "ready" ? state.database : null;
  return (
    <DatabaseContext.Provider value={database}>
      <LanguageProvider database={database} opening={state.phase === "opening"}>
        <StorageContent state={state} onRetry={retryConnection}>
          {children}
        </StorageContent>
      </LanguageProvider>
    </DatabaseContext.Provider>
  );
}

function StorageContent({
  children,
  state,
  onRetry,
}: {
  children: ReactNode;
  state: StorageState;
  onRetry: () => void;
}) {
  const { ready, t } = useLanguage();
  const pathname = usePathname();
  const inRounds = pathname === "/" || pathname === "/rounds" || pathname.startsWith("/rounds/");
  const showFirstUse = ready && state.phase === "ready" && state.created && !inRounds;

  return (
    <div className={styles.boundary}>
      {(!ready || state.phase !== "ready" || showFirstUse) && (
        <div className={`content-frame ${showFirstUse ? styles.firstUse : ""}`}>
          <div className={`${styles.notice} ${showFirstUse ? styles.firstUse : ""}`}>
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
            {showFirstUse && <p>{t("storageFirstUse")}</p>}
          </div>
        </div>
      )}
      <div hidden={!ready}>{children}</div>
    </div>
  );
}
