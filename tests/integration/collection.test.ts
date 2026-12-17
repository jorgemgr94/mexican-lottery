import { expect, test, vi } from "vitest";
import { getCard, listCards, updateCard } from "@/storage/cards";
import { openDatabase } from "@/storage/database";
import { createTable, deleteTable, getTable, listTables, updateTable } from "@/storage/tables";
import { layouts } from "../fixtures/loteria";

test("merges card edits, decodes replacement images before writes and preserves the prior image on failure", async () => {
  const { database } = await openDatabase();
  expect(await listCards(database)).toHaveLength(54);
  const first = new Blob(["first"], { type: "image/png" });
  const replacement = new Blob(["replacement"], { type: "image/png" });
  await updateCard(database, 7, { name: " Blue Moon " });
  const transaction = vi.spyOn(IDBDatabase.prototype, "transaction");
  try {
    const decoded = vi.fn(async () => { expect(transaction).not.toHaveBeenCalled(); });
    await updateCard(database, 7, { picture: first }, decoded);
    expect(decoded).toHaveBeenCalledWith(first);
    await updateCard(database, 7, { picture: replacement }, async () => {});
    expect((await getCard(database, 7))?.picture?.size).toBe(replacement.size);
    await expect(updateCard(database, 7, { picture: first }, async () => { throw Error("decode"); })).rejects.toThrow();
    expect(await getCard(database, 7)).toMatchObject({ number: 7, name: " Blue Moon ", picture: { size: replacement.size } });
    expect(await getCard(database, 8)).not.toHaveProperty("name");
  } finally {
    transaction.mockRestore();
    database.close();
  }
});

test("serializes duplicate inserts, allows self-reordering, rejects stale revisions and never recycles IDs", async () => {
  const { database } = await openDatabase();
  const { database: other } = await openDatabase();
  try {
    expect(await listTables(database)).toEqual([]);
    const [created, duplicate] = await Promise.all([
      createTable(database, layouts.A.cells),
      createTable(other, layouts.A.cells.toReversed()),
    ]);
    expect(created).toMatchObject({ status: "saved", table: { id: 1, revision: 1 } });
    expect(duplicate).toEqual({ status: "duplicate", id: 1 });
    expect(await createTable(database, layouts.B.cells)).toMatchObject({ status: "saved", table: { id: 2 } });
    expect(await updateTable(database, 1, 1, layouts.B.cells)).toEqual({ status: "duplicate", id: 2 });
    expect(await updateTable(database, 1, 1, layouts.A.cells.toReversed())).toMatchObject({
      status: "saved", table: { id: 1, revision: 2, cells: layouts.A.cells.toReversed() },
    });
    expect(await updateTable(other, 1, 1, layouts.C.cells)).toMatchObject({ status: "stale", table: { revision: 2 } });
    expect(await deleteTable(other, 1, 1)).toMatchObject({ status: "stale" });
    expect(await deleteTable(database, 1, 2)).toEqual({ status: "deleted" });
    expect(await getTable(other, 1)).toBeUndefined();
    expect(await deleteTable(other, 1, 2)).toEqual({ status: "missing" });
    expect(await createTable(other, layouts.A.cells)).toMatchObject({ status: "saved", table: { id: 3 } });
  } finally {
    database.close();
    other.close();
  }
});

test("rolls back on quota errors and allows retry using the same revision", async () => {
  const { database } = await openDatabase();
  await createTable(database, layouts.A.cells);
  const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementationOnce(() => {
    throw new DOMException("Limit reached", "QuotaExceededError");
  });
  try {
    await expect(updateTable(database, 1, 1, layouts.C.cells)).rejects.toMatchObject({ code: "quota" });
    expect(await getTable(database, 1)).toMatchObject({ revision: 1, cells: layouts.A.cells });
    expect(await updateTable(database, 1, 1, layouts.C.cells)).toMatchObject({ status: "saved", table: { revision: 2 } });
  } finally {
    put.mockRestore();
    database.close();
  }
});
