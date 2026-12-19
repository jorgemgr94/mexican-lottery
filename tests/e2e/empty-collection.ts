import { test as base } from "@playwright/test";

/** Preloaded legacy collection fixture. Fresh startup is covered separately.
 * Build the fixture before any application script runs, without racing the
 * browser's upgrade/open events against starter installation. */
export const test = base.extend({
  context: async ({ context, baseURL }, provide) => {
    const setup = await context.newPage();
    await setup.route("**/__empty_collection_fixture__", (route) =>
      route.fulfill({ contentType: "text/html", body: "<!doctype html><title>Collection fixture</title>" }),
    );
    await setup.goto(new URL("/__empty_collection_fixture__", baseURL).href);
    await setup.evaluate(
      () =>
        new Promise<void>((resolve, reject) => {
          const request = indexedDB.open("loteria", 1);
          request.onupgradeneeded = () => {
            const database = request.result;
            database.createObjectStore("preferences", { keyPath: "key" });
            const cards = database.createObjectStore("cards", { keyPath: "number" });
            database
              .createObjectStore("tables", { keyPath: "id", autoIncrement: true })
              .createIndex("setKey", "setKey", { unique: true });
            const counters = database.createObjectStore("counters", { keyPath: "key" });
            database.createObjectStore("active", { keyPath: "key" });
            database
              .createObjectStore("rounds", { keyPath: "roundNumber" })
              .createIndex("finishedAt", "finishedAt");
            database.createObjectStore("simulations", { keyPath: "id" }).createIndex("savedAt", "savedAt");
            const updatedAt = new Date().toISOString();
            for (let number = 1; number <= 54; number++) cards.add({ number, updatedAt });
            counters.add({ key: "round", nextNumber: 1 });
            counters.add({ key: "starter-tables-v1", nextNumber: 27 });
            counters.add({ key: "starter-tables-v2", nextNumber: 27 });
          };
          request.onsuccess = () => {
            request.result.close();
            resolve();
          };
          request.onerror = () => reject(request.error);
        }),
    );
    await setup.close();
    await provide(context);
  },
});
