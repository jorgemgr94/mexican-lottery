import { unwrap } from "idb";
import { expect, test, vi } from "vitest";
import { openDatabase } from "@/storage/database";
import { loadLanguage, saveLanguage } from "@/storage/preferences";

test("falls back for missing and unsupported preferences without writing", async () => {
  const { database } = await openDatabase();
  expect(await loadLanguage(database)).toBe("en-US");
  expect(await database.count("preferences")).toBe(0);
  const transaction = unwrap(database).transaction("preferences", "readwrite");
  transaction.objectStore("preferences").put({ key: "interface", language: "fr-FR" });
  await new Promise<void>((resolve) => { transaction.oncomplete = () => resolve(); });
  expect(await loadLanguage(database)).toBe("en-US");
  expect(await database.get("preferences", "interface")).toEqual({ key: "interface", language: "fr-FR" });
  database.close();
});

test("competing connections keep the last successful commit", async () => {
  const first = (await openDatabase()).database;
  const second = (await openDatabase()).database;
  await Promise.all([saveLanguage(first, "es-MX"), saveLanguage(second, "en-US")]);
  expect(await loadLanguage(first)).toBe("en-US");
  await Promise.all([saveLanguage(second, "en-US"), saveLanguage(first, "es-MX")]);
  expect(await loadLanguage(second)).toBe("es-MX");
  first.close();
  second.close();
});

test("a request that succeeds before an abort leaves the last committed preference intact", async () => {
  const first = (await openDatabase()).database;
  const second = (await openDatabase()).database;
  await saveLanguage(first, "en-US");

  const original = IDBObjectStore.prototype.put;
  const abort = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementationOnce(function (this: IDBObjectStore, value) {
    const request = original.call(this, value);
    request.addEventListener("success", () => this.transaction.abort(), { once: true });
    return request;
  });

  try {
    await expect(saveLanguage(first, "es-MX")).rejects.toMatchObject({ code: "aborted" });
    expect(await loadLanguage(second)).toBe("en-US");
  } finally {
    abort.mockRestore();
  }
  await saveLanguage(first, "es-MX");
  expect(await loadLanguage(second)).toBe("es-MX");
  first.close();
  second.close();
});
