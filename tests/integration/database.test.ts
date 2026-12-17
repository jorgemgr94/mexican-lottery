import { openDB, unwrap } from "idb";
import { expect, test, vi } from "vitest";
import { openDatabase } from "@/storage/database";
import { databaseName } from "@/storage/schema";
import { withTransaction } from "@/storage/transactions";

test("initializes seven stores once and reopens existing data", async () => {
  const { database, created } = await openDatabase();
  expect(created).toBe(true);
  expect([...database.objectStoreNames].sort()).toEqual([
    "active", "cards", "counters", "preferences", "rounds", "simulations", "tables",
  ]);
  expect((await database.getAll("cards")).map(({ number }) => number))
    .toEqual(Array.from({ length: 54 }, (_, index) => index + 1));
  expect(await database.get("cards", 7)).toMatchObject({ number: 7, updatedAt: expect.any(String) });
  expect(await database.get("counters", "round")).toEqual({ key: "round", nextNumber: 1 });
  for (const store of ["active", "tables", "rounds", "simulations", "preferences"] as const) {
    expect(await database.count(store)).toBe(0);
  }
  const indexes = database.transaction(["tables", "rounds", "simulations"], "readonly");
  expect(indexes.objectStore("tables").index("setKey").unique).toBe(true);
  expect(indexes.objectStore("tables").autoIncrement).toBe(true);
  expect(indexes.objectStore("rounds").index("finishedAt").keyPath).toBe("finishedAt");
  expect(indexes.objectStore("simulations").index("savedAt").keyPath).toBe("savedAt");
  await indexes.done;
  const card = (await database.get("cards", 7))!;
  await database.put("cards", { ...card, name: "Blue Moon" });
  database.close();

  const reopened = await openDatabase();
  expect(reopened.created).toBe(false);
  expect(await reopened.database.get("cards", 7)).toEqual({ ...card, name: "Blue Moon" });
  expect(await reopened.database.count("cards")).toBe(54);
  reopened.database.close();
});

test("reports a blocked open and resumes the pending request", async () => {
  const original = indexedDB.open.bind(indexedDB);
  vi.spyOn(indexedDB, "open").mockImplementationOnce((name, version) => {
    const request = original(name, version);
    request.addEventListener("upgradeneeded", () => {
      request.dispatchEvent(new IDBVersionChangeEvent("blocked", { oldVersion: 0, newVersion: 1 }));
    });
    return request;
  });
  const blocked = vi.fn();
  try {
    const { database } = await openDatabase({ blocked });
    expect(blocked).toHaveBeenCalledOnce();
    expect(await database.count("cards")).toBe(54);
    database.close();
  } finally {
    vi.restoreAllMocks();
  }
});

test("closes its stale connection, preserving data through a blocked newer upgrade", async () => {
  const stale = vi.fn();
  const { database } = await openDatabase({ stale });
  const blocker = await openDB(databaseName, 1);
  const blocked = vi.fn(() => blocker.close());
  const upgraded = await openDB(databaseName, 2, { blocked });
  expect(stale).toHaveBeenCalledOnce();
  expect(blocked).toHaveBeenCalledOnce();
  expect(() => unwrap(database).transaction("cards")).toThrow(expect.objectContaining({ name: "InvalidStateError" }));
  expect(await upgraded.count("cards")).toBe(54);
  upgraded.close();
});

test("preserves existing records after a failed open", async () => {
  const initial = await openDatabase();
  await initial.database.put("preferences", { key: "interface", language: "es-MX" });
  initial.database.close();
  const newer = await openDB(databaseName, 2);
  newer.close();

  await expect(openDatabase()).rejects.toMatchObject({ code: "stale" });
  const recovered = await openDB(databaseName, 2);
  expect(await recovered.get("preferences", "interface")).toEqual({ key: "interface", language: "es-MX" });
  expect(await recovered.count("cards")).toBe(54);
  recovered.close();
});

test("rolls back aborted and quota-failed writes and allows a fresh retry", async () => {
  const { database } = await openDatabase();
  await expect(withTransaction(database, ["counters"], "readwrite", async (transaction) => {
    await transaction.objectStore("counters").put({ key: "round", nextNumber: 2 });
    transaction.abort();
  })).rejects.toMatchObject({ code: "aborted", retryable: true });
  expect(await database.get("counters", "round")).toEqual({ key: "round", nextNumber: 1 });

  await expect(withTransaction(database, ["counters"], "readwrite", async (transaction) => {
    await transaction.objectStore("counters").put({ key: "round", nextNumber: 3 });
    throw new DOMException("Storage quota exceeded", "QuotaExceededError");
  })).rejects.toMatchObject({ code: "quota", retryable: true });
  expect(await database.get("counters", "round")).toEqual({ key: "round", nextNumber: 1 });

  await withTransaction(database, ["counters"], "readwrite", (transaction) =>
    transaction.objectStore("counters").put({ key: "round", nextNumber: 4 }));
  expect(await database.get("counters", "round")).toEqual({ key: "round", nextNumber: 4 });
  database.close();
});
