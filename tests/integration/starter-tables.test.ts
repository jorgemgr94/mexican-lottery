import { expect, test, vi } from "vitest";
import { openDatabase } from "@/storage/database";
import { installStarterTables } from "@/storage/starterTables";
import { legacyStarterTablesKey, starterTablesKey } from "@/storage/schema";
import { canonicalSetKey, validateLayout } from "@/domain/collection";
import { makeSnapshots } from "@/domain/snapshots";
import { createTable, deleteTable, updateTable } from "@/storage/tables";
import { activeFixture, finishedFixture } from "../e2e/round-fixtures";
import { comparisonFixture } from "../e2e/history-fixtures";
import { starterTables } from "@/domain/starterTables";
import { layouts } from "../fixtures/loteria";

test("installs 26 unique named physical layouts and preserves replacements and deletions", async () => {
  const { database } = await openDatabase();
  try {
    await createTable(database, layouts.A.cells);
    expect(await installStarterTables(database)).toBe(true);
    const records = await database.getAll("tables");
    expect(records).toHaveLength(26);
    expect(records.map(({ cells }) => cells)).toEqual(starterTables);
    expect(records[0].cells).toEqual([28, 5, 12, 16, 27, 40, 49, 31, 19, 42, 20, 30, 8, 15, 4, 9]);
    expect(records[25].cells).toEqual([17, 24, 28, 46, 25, 7, 32, 48, 51, 6, 36, 44, 41, 39, 20, 9]);
    expect(records.map(({ name }) => name)).toEqual(Array.from({ length: 26 }, (_, i) => `Tabla ${i + 1}`));
    expect(records.every(({ cells }) => validateLayout(cells).ok)).toBe(true);
    expect(new Set(records.map(({ setKey }) => setKey)).size).toBe(26);
    expect(makeSnapshots(records)[0].name).toBe("Tabla 1");
    await updateTable(database, 1, records[0].revision, layouts.B.cells);
    await deleteTable(database, 2, 1);
    expect(await installStarterTables(database)).toBe(false);
    expect(await database.count("tables")).toBe(25);
    expect(await database.get("tables", 1)).toMatchObject({
      name: "Tabla 1",
      cells: layouts.B.cells,
      revision: records[0].revision + 1,
    });
    database.close();
    const reopened = await openDatabase();
    expect(await installStarterTables(reopened.database)).toBe(false);
    expect(await reopened.database.count("tables")).toBe(25);
    reopened.database.close();
  } finally {
    database.close();
  }
});

test("rolls back a failed replacement and supports retry", async () => {
  const { database } = await openDatabase();
  try {
    await createTable(database, layouts.A.cells);
    const original = await database.getAll("tables");
    const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementationOnce(() => {
      throw new DOMException("Starter set quota test", "QuotaExceededError");
    });
    await expect(installStarterTables(database)).rejects.toMatchObject({ code: "quota" });
    put.mockRestore();
    expect(await database.getAll("tables")).toEqual(original);
    expect(await database.get("counters", starterTablesKey)).toBeUndefined();
    expect(await installStarterTables(database)).toBe(true);
    expect(await database.count("tables")).toBe(26);
  } finally {
    vi.restoreAllMocks();
    database.close();
  }
});

test("two tabs install once and do not alter histories or preferences", async () => {
  const a = await openDatabase();
  const b = await openDatabase();
  try {
    await a.database.put("preferences", { key: "interface", language: "es-MX" });
    const active = activeFixture(
      Array.from({ length: 54 }, (_, index) => index + 1),
      1,
    );
    const finished = finishedFixture(7);
    const comparison = comparisonFixture(1);
    await a.database.put("active", active);
    await a.database.put("rounds", finished);
    await a.database.put("simulations", comparison);
    const result = await Promise.all([installStarterTables(a.database), installStarterTables(b.database)]);
    expect(result.sort()).toEqual([false, true]);
    expect(await a.database.count("tables")).toBe(26);
    expect(await a.database.get("active", "current")).toEqual(active);
    expect(await a.database.get("rounds", 7)).toEqual(finished);
    expect(await a.database.get("simulations", comparison.id)).toEqual(comparison);
    expect(await a.database.get("preferences", "interface")).toEqual({ key: "interface", language: "es-MX" });
    expect(await a.database.get("counters", "round")).toEqual({ key: "round", nextNumber: 1 });
  } finally {
    a.database.close();
    b.database.close();
  }
});

test("replaces legacy slots and preserves additional tables even when a physical layout matches", async () => {
  const { database } = await openDatabase();
  try {
    await database.put("counters", { key: legacyStarterTablesKey, nextNumber: 27 });
    await createTable(database, layouts.A.cells);
    const cells = [...starterTables[0]].reverse();
    const extra = {
      id: 27,
      name: "Custom",
      cells,
      setKey: canonicalSetKey(cells),
      revision: 4,
      createdAt: "2026-12-18",
      updatedAt: "2026-12-18",
    };
    await database.put("tables", extra);
    expect(await installStarterTables(database)).toBe(true);
    expect(await database.count("tables")).toBe(27);
    expect(await database.get("tables", 27)).toEqual(extra);
    expect(await database.get("tables", 1)).toMatchObject({
      name: "Tabla 1",
      cells: starterTables[0],
      revision: 2,
    });
    expect(await createTable(database, starterTables[0])).toMatchObject({ status: "duplicate" });
    await deleteTable(database, 27, extra.revision);
    expect(await createTable(database, starterTables[0])).toEqual({ status: "duplicate", id: 1 });
    expect(await updateTable(database, 2, 1, starterTables[0])).toEqual({ status: "duplicate", id: 1 });
    expect(await installStarterTables(database)).toBe(false);
    expect(await database.get("tables", 27)).toBeUndefined();
  } finally {
    database.close();
  }
});
