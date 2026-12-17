import type { Page } from "@playwright/test";
import type { ActiveRoundRecord, RoundRecord, TableRecord } from "../../src/storage/schema";
import { interactiveRound, layouts } from "../fixtures/loteria";

const time = "2026-12-16T19:00:00.000Z";

export const roundTables: TableRecord[] = Object.values(layouts).slice(0, 2).map(({ id, cells }) => ({
  id, cells: [...cells], setKey: cells.toSorted((left, right) => left - right).join(","),
  revision: 1, createdAt: time, updatedAt: time,
}));

export function activeFixture(deck: readonly number[], draws = 0): ActiveRoundRecord {
  return {
    key: "current", roundNumber: 1, revision: draws, startedAt: time,
    participants: roundTables.map(({ id, cells }) => ({ id, cells })),
    drawn: deck.slice(0, draws), remaining: deck.slice(draws),
  };
}

export function finishedFixture(roundNumber: number, seconds = roundNumber): RoundRecord {
  return {
    roundNumber, startedAt: time, finishedAt: new Date(Date.parse(time) + seconds * 1_000).toISOString(),
    participants: roundTables.map(({ id, cells }) => ({ id, cells })),
    drawn: interactiveRound.regular.slice(0, 17),
    finishers: [1, 2], tiebreak: interactiveRound.expected.tiebreak, winnerId: 2,
  };
}

export async function writeRoundFixtures(page: Page, fixtures: {
  tables?: TableRecord[]; active?: ActiveRoundRecord; rounds?: RoundRecord[]; deleteTables?: number[];
}) {
  await page.evaluate(async ({ tables, active, rounds, deleteTables }) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("loteria", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction(["tables", "active", "counters", "rounds"], "readwrite");
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
        for (const table of tables ?? []) transaction.objectStore("tables").put(table);
        for (const id of deleteTables ?? []) transaction.objectStore("tables").delete(id);
        if (active) {
          transaction.objectStore("active").put(active);
          transaction.objectStore("counters").put({ key: "round", nextNumber: active.roundNumber + 1 });
        }
        for (const round of rounds ?? []) transaction.objectStore("rounds").put(round);
      });
    } finally {
      database.close();
    }
  }, fixtures);
}

export function readRoundFixtures(page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("loteria", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<{ active?: ActiveRoundRecord; rounds: RoundRecord[] }>((resolve, reject) => {
        const transaction = database.transaction(["active", "rounds"], "readonly");
        const active = transaction.objectStore("active").get("current");
        const rounds = transaction.objectStore("rounds").getAll();
        transaction.oncomplete = () => resolve({ active: active.result, rounds: rounds.result });
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  });
}
