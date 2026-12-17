import { openDB } from "idb";
import { expect, test } from "vitest";

test("opens an isolated IndexedDB database", async () => {
  const db = await openDB("test-environment", 1, {
    upgrade(database) {
      database.createObjectStore("records");
    },
  });

  try {
    await db.put("records", "value", "key");
    expect(await db.get("records", "key")).toBe("value");
  } finally {
    db.close();
  }
});

test("resets IndexedDB for the next test", async () => {
  expect(await indexedDB.databases()).toEqual([]);
});
