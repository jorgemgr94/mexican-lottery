"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocalDatabase } from "@/components/StorageBoundary";
import type { DisplayCard } from "@/components/CardFace";
import type { CardRecord, LoteriaDatabase } from "@/storage/schema";
import { StorageError } from "@/storage/transactions";

type Resource<T> =
  | { status: "loading" | "error" }
  | { status: "ready"; data: T };

export function useCollectionResource<T>(read: (database: LoteriaDatabase) => Promise<T>) {
  const database = useLocalDatabase();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: typeof read;
    database: LoteriaDatabase;
    attempt: number;
    value: Resource<T>;
  }>();

  useEffect(() => {
    if (!database) return;
    let active = true;
    function publish(value: Resource<T>) {
      if (active && database) setResult({ key: read, database, attempt, value });
    }
    void read(database).then((data) => publish({ status: "ready", data }), () => publish({ status: "error" }));
    return () => { active = false; };
  }, [database, read, attempt]);

  const current: Resource<T> = !database
    ? { status: "error" }
    : result?.key === read && result.database === database && result.attempt === attempt
      ? result.value
      : { status: "loading" };
  return { resource: current, retry: () => setAttempt((value) => value + 1) };
}

export function useCardFaces(cards: readonly CardRecord[]) {
  return useMemo(() => new Map<number, DisplayCard>(cards.map(({ number, name }) => [
    number, { number, name },
  ])), [cards]);
}

export function isQuotaError(error: unknown) {
  return error instanceof StorageError && error.code === "quota";
}
