import type { Page } from "@playwright/test";
import type { RoundRecord, SimulationRecord } from "../../src/storage/schema";
import { roundTables } from "./round-fixtures";

export function comparisonFixture(index: number): SimulationRecord {
  return {
    id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    savedAt: new Date(Date.UTC(2026, 11, 16, 20, 0, index)).toISOString(),
    settings: { mode: "fixed", rounds: 1, groupSize: 2 },
    eligibleTables: roundTables.map(({ id, cells }) => ({ id, cells })),
    completionCounts: { one: 0, two: 1, threeOrMore: 0 },
    regularDraws: { min: 17, sum: 17, max: 17 },
    tableTotals: [{ tableId: 1, appearances: 1, wins: 0, ties: 1 }, { tableId: 2, appearances: 1, wins: 1, ties: 1 }],
    pairTotals: [{ lowerId: 1, higherId: 2, count: 1 }],
  };
}

export function historyRecords(page: Page, changes?: {
  simulations?: SimulationRecord[];
  removeComparison?: string;
  removeRound?: number;
}) {
  return page.evaluate(async (edits) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("loteria", 1);
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<{ rounds: RoundRecord[]; simulations: SimulationRecord[] }>((resolve, reject) => {
        const transaction = database.transaction(["simulations", "rounds"], edits ? "readwrite" : "readonly");
        const simulations = transaction.objectStore("simulations");
        const rounds = transaction.objectStore("rounds");
        for (const comparison of edits?.simulations ?? []) simulations.put(comparison);
        if (edits?.removeComparison !== undefined) simulations.delete(edits.removeComparison);
        if (edits?.removeRound !== undefined) rounds.delete(edits.removeRound);
        const comparisons = simulations.getAll();
        const finished = rounds.getAll();
        transaction.oncomplete = () => resolve({ rounds: finished.result, simulations: comparisons.result });
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  }, changes);
}
