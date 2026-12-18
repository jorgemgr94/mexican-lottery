import { expect, test, vi } from "vitest";
import { openDatabase } from "@/storage/database";
import { installStarterTables } from "@/storage/starterTables";
import { starterTablesKey } from "@/storage/schema";
import { validateLayout } from "@/domain/collection";
import { makeSnapshots } from "@/domain/snapshots";
import { createTable, deleteTable, updateTable } from "@/storage/tables";
import { activeFixture, finishedFixture } from "../e2e/round-fixtures";
import { comparisonFixture } from "../e2e/history-fixtures";
import { layouts } from "../fixtures/loteria";

test("installs 26 unique named samples and preserves replacements and deletions", async () => {
  const { database } = await openDatabase();
  try {
    await createTable(database, layouts.A.cells);
    expect(await installStarterTables(database)).toBe(true);
    const records = await database.getAll("tables");
    expect(records).toHaveLength(26);
    expect(records.map(({ name }) => name)).toEqual(Array.from({ length: 26 }, (_, i) => `Tabla ${i + 1}`));
    expect(records.every(({ cells }) => validateLayout(cells).ok)).toBe(true);
    expect(new Set(records.map(({ setKey }) => setKey)).size).toBe(26);
    expect(makeSnapshots(records)[0].name).toBe("Tabla 1");
    await updateTable(database, 1, 1, layouts.B.cells);
    await deleteTable(database, 2, 1);
    expect(await installStarterTables(database)).toBe(false);
    expect(await database.count("tables")).toBe(25);
    expect(await database.get("tables", 1)).toMatchObject({ name: "Tabla 1", cells: layouts.B.cells, revision: 2 });
    database.close();
    const reopened = await openDatabase();
    expect(await installStarterTables(reopened.database)).toBe(false);
    expect(await reopened.database.count("tables")).toBe(25);
    reopened.database.close();
  } finally { database.close(); }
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
  } finally { vi.restoreAllMocks(); database.close(); }
});

test("two tabs install once and do not alter histories or preferences", async () => {
  const a = await openDatabase();
  const b = await openDatabase();
  try {
    await a.database.put("preferences", { key: "interface", language: "es-MX" });
    const active = activeFixture(Array.from({ length: 54 }, (_, index) => index + 1), 1);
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
  } finally { a.database.close(); b.database.close(); }
});
