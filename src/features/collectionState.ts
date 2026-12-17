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

export function usePictureUrls(pictures: readonly Blob[]) {
  const [urls, setUrls] = useState(() => new Map<Blob, string>());

  useEffect(() => {
    const next = new Map([...new Set(pictures)].map((picture) => [picture, URL.createObjectURL(picture)]));
    let active = true;
    queueMicrotask(() => { if (active) setUrls(next); });
    return () => {
      active = false;
      next.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [pictures]);

  return urls;
}

export function useCardFaces(cards: readonly CardRecord[]) {
  const pictures = useMemo(() => cards.flatMap((card) => card.picture ? [card.picture] : []), [cards]);
  const urls = usePictureUrls(pictures);
  return useMemo(() => new Map<number, DisplayCard>(cards.map((card) => [
    card.number,
    { number: card.number, name: card.name, picture: card.picture && urls.get(card.picture) },
  ])), [cards, urls]);
}

export function isQuotaError(error: unknown) {
  return error instanceof StorageError && error.code === "quota";
}
