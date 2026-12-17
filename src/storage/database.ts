import { openDB, unwrap } from "idb";
import { databaseName, databaseVersion, roundCounterKey, type LoteriaDatabase, type LoteriaSchema } from "./schema";
import { toStorageError } from "./transactions";

type DatabaseEvents = {
  blocked?: () => void;
  stale?: () => void;
  terminated?: () => void;
};

function createStores(database: LoteriaDatabase) {
  database.createObjectStore("preferences", { keyPath: "key" });
  const cards = unwrap(database.createObjectStore("cards", { keyPath: "number" }));
  const tables = database.createObjectStore("tables", { keyPath: "id", autoIncrement: true });
  tables.createIndex("setKey", "setKey", { unique: true });
  const counters = unwrap(database.createObjectStore("counters", { keyPath: "key" }));
  database.createObjectStore("active", { keyPath: "key" });
  database.createObjectStore("rounds", { keyPath: "roundNumber" }).createIndex("finishedAt", "finishedAt");
  database.createObjectStore("simulations", { keyPath: "id" }).createIndex("savedAt", "savedAt");

  const updatedAt = new Date().toISOString();
  for (let number = 1; number <= 54; number += 1) {
    cards.add({ number, updatedAt } satisfies LoteriaSchema["cards"]["value"]);
  }
  counters.add({ key: roundCounterKey, nextNumber: 1 } satisfies LoteriaSchema["counters"]["value"]);
}

export async function openDatabase(events: DatabaseEvents = {}) {
  let created = false;
  let upgradeError: unknown;

  try {
    const database = await openDB<LoteriaSchema>(databaseName, databaseVersion, {
      upgrade(db, previousVersion, _version, transaction) {
        if (previousVersion === 0) {
          try {
            createStores(db);
            created = true;
          } catch (cause) {
            upgradeError = cause;
            transaction.abort();
          }
        }
      },
      blocked: events.blocked,
      blocking(_currentVersion, _nextVersion, event) {
        (event.target as IDBDatabase).close();
        events.stale?.();
      },
      terminated: events.terminated,
    });
    return { database, created };
  } catch (cause) {
    throw toStorageError(upgradeError ?? cause);
  }
}
