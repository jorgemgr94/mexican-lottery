import { expect, test, vi } from "vitest";
import { cancelRound, readActiveRound, startRound } from "@/storage/activeRound";
import { commitDraw, prepareDraw } from "@/storage/commitDraw";
import { openDatabase } from "@/storage/database";
import { captureRoundNumbers, deleteRounds, listRounds } from "@/storage/roundHistory";
import type { ActiveRoundRecord, LoteriaDatabase, RoundRecord } from "@/storage/schema";
import { createTable, deleteTable } from "@/storage/tables";
import { interactiveRound, layouts, reloadRound } from "../fixtures/loteria";

async function addTables(database: LoteriaDatabase) {
  await createTable(database, layouts.A.cells);
  await createTable(database, layouts.B.cells);
}

test("concurrent starts reserve one ID, cancel checks revision and the counter advances", async () => {
  const { database } = await openDatabase();
  const { database: other } = await openDatabase();
  try {
    await addTables(database);
    expect(await startRound(database, new Set([1, 55]))).toEqual({ status: "invalid-selection" });
    const starts = await Promise.all([
      startRound(database, new Set([2, 1]), () => reloadRound.regular),
      startRound(other, new Set([1, 2]), () => reloadRound.regular),
    ]);
    expect(starts.map((result) => result.status).sort()).toEqual(["active", "started"]);
    const active = await readActiveRound(database);
    expect(active).toMatchObject({ roundNumber: 1, drawn: [], remaining: reloadRound.regular, participants: reloadRound.tables });
    expect(await cancelRound(other, { roundNumber: 1, revision: 99 })).toEqual({ status: "stale" });
    expect(await cancelRound(other, active!)).toEqual({ status: "cancelled" });
    expect(await listRounds(database)).toEqual([]);
    expect(await startRound(database, new Set([1, 2]))).toMatchObject({ status: "started", round: { roundNumber: 2 } });
    expect(await cancelRound(other, active!)).toEqual({ status: "stale" });
  } finally {
    other.close();
    database.close();
  }
});

test("draws use a revision check and reopening retains the remaining order and original snapshots", async () => {
  const { database } = await openDatabase();
  await addTables(database);
  await startRound(database, new Set([1, 2]), () => reloadRound.regular);
  const active = (await readActiveRound(database))!;
  const { database: other } = await openDatabase();
  try {
    const first = await commitDraw(database, prepareDraw(active));
    expect(first).toMatchObject({ status: "active", round: { drawn: [20] } });
    expect(await commitDraw(other, prepareDraw(active))).toEqual({ status: "stale" });
    expect(await cancelRound(other, active)).toEqual({ status: "stale" });
    await deleteTable(database, 1, 1);
  } finally {
    database.close();
    other.close();
  }
  const reopened = (await openDatabase()).database;
  try {
    expect(await readActiveRound(reopened)).toMatchObject({
      revision: active.revision + 1, participants: reloadRound.tables,
      drawn: [20], remaining: reloadRound.regular.slice(1),
    });
  } finally {
    reopened.close();
  }
});

test("failed final write rolls back the result and retry uses the same tiebreak deck", async () => {
  const { database } = await openDatabase();
  try {
    await addTables(database);
    const initial = await startRound(database, new Set([1, 2]), () => interactiveRound.regular);
    if (initial.status !== "started") throw new Error("Fixture did not start");
    const active: ActiveRoundRecord = {
      ...initial.round, revision: 16, drawn: interactiveRound.regular.slice(0, 16),
      remaining: interactiveRound.regular.slice(16),
    };
    await database.put("active", active);
    const source = vi.fn(() => interactiveRound.tiebreak);
    const attempt = prepareDraw(active, source);
    const nativeDelete = IDBObjectStore.prototype.delete;
    const fault = vi.spyOn(IDBObjectStore.prototype, "delete").mockImplementationOnce(function (this: IDBObjectStore, key) {
      if (this.name === "active") throw new DOMException("Quota test", "QuotaExceededError");
      return nativeDelete.call(this, key);
    });
    try {
      await expect(commitDraw(database, attempt)).rejects.toMatchObject({ code: "quota" });
    } finally {
      fault.mockRestore();
    }
    expect(await listRounds(database)).toEqual([]);
    expect(await readActiveRound(database)).toEqual(active);
    expect(await commitDraw(database, attempt)).toMatchObject({
      status: "finished", round: {
        drawn: interactiveRound.regular.slice(0, 17), participants: interactiveRound.tables,
        finishers: [1, 2], winnerId: 2, tiebreak: interactiveRound.expected.tiebreak,
      },
    });
    expect(source).toHaveBeenCalledOnce();
    expect(await readActiveRound(database)).toBeUndefined();
    expect(await commitDraw(database, attempt)).toEqual({ status: "missing" });
    expect(await listRounds(database)).toHaveLength(1);
  } finally {
    database.close();
  }
});

test("history stays ordered and deletion affects only captured IDs still present", async () => {
  const { database } = await openDatabase();
  const { database: other } = await openDatabase();
  const result: RoundRecord = {
    roundNumber: 1, startedAt: "2026-01-01T10:00:00Z", finishedAt: "2026-01-01T10:01:00Z",
    participants: interactiveRound.tables.map((table) => ({ ...table, cells: [...table.cells] })),
    drawn: interactiveRound.regular.slice(0, 17), finishers: [1, 2],
    tiebreak: interactiveRound.expected.tiebreak, winnerId: 2,
  };
  try {
    await database.add("rounds", result);
    await database.add("rounds", { ...result, roundNumber: 2, finishedAt: "2026-01-01T10:02:00Z" });
    expect((await listRounds(database)).map((round) => round.roundNumber)).toEqual([2, 1]);
    const captured = await captureRoundNumbers(database);
    expect(await captureRoundNumbers(database, 2)).toEqual([2]);
    expect(await captureRoundNumbers(database, 999)).toEqual([]);
    await other.delete("rounds", 1);
    await other.add("rounds", { ...result, roundNumber: 3, finishedAt: "2026-01-01T10:03:00Z" });
    await deleteRounds(database, captured);
    expect(await listRounds(database)).toEqual([{ ...result, roundNumber: 3, finishedAt: "2026-01-01T10:03:00Z" }]);
  } finally {
    other.close();
    database.close();
  }
});
