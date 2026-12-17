import { expect, test, vi } from "vitest";
import { openDatabase } from "@/storage/database";
import { saveSimulation, listSimulations, captureSimulationIds, deleteSimulations } from "@/storage/simulations";
import type { SimulationRecord } from "@/storage/schema";
import { comparison } from "../fixtures/loteria";

const id = "fb013d52-71bc-4e35-9c35-543fda96192a";
const otherId = "4c48d962-5805-45d4-8c11-b73bea51af5d";

test("saves snapshots and aggregates only, retries idempotently and deletes captured records only", async () => {
  const { database } = await openDatabase();
  const record: SimulationRecord = {
    id, savedAt: "2026-12-16T00:00:00Z",
    settings: { mode: "fixed", rounds: 3, groupSize: 3 },
    eligibleTables: comparison.tables.map(({ id, cells }) => ({ id, cells: [...cells] })),
    completionCounts: comparison.expected.completionCounts,
    regularDraws: { min: 40, sum: 132, max: 48 },
    tableTotals: comparison.expected.tableTotals,
    pairTotals: comparison.expected.pairTotals.map(({ lowerId, higherId, count }) => ({ lowerId, higherId, count })),
  };
  const source = { ...record, drawn: [1, 2], progress: 3 };
  const failure = vi.spyOn(IDBObjectStore.prototype, "add").mockImplementationOnce(() => {
    throw new DOMException("Test quota fault", "QuotaExceededError");
  });
  try {
    await expect(saveSimulation(database, source)).rejects.toMatchObject({ code: "quota" });
  } finally { failure.mockRestore(); }
  expect(await listSimulations(database)).toEqual([]);
  await saveSimulation(database, source);
  await saveSimulation(database, source);
  const captured = await captureSimulationIds(database);
  expect(await captureSimulationIds(database, id)).toEqual([id]);
  source.eligibleTables[0].cells.reverse();
  const { database: other } = await openDatabase();
  try {
    await saveSimulation(other, { ...record, id: otherId, savedAt: "2026-12-16T00:00:01Z" });
    const history = await listSimulations(database);
    expect(history.map((entry) => entry.id)).toEqual([otherId, id]);
    expect(history[1].eligibleTables[0].cells).toEqual(comparison.tables[0].cells);
    expect(history[1]).not.toHaveProperty("drawn");
    expect(history[1]).not.toHaveProperty("progress");
    await deleteSimulations(database, captured);
    expect((await listSimulations(database)).map((entry) => entry.id)).toEqual([otherId]);
    expect(await database.count("rounds")).toBe(0);
  } finally { other.close(); database.close(); }
});
