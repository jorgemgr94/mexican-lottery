import { canonicalSetKey } from "@/domain/collection";
import { starterTables } from "@/domain/starterTables";
import { starterTablesKey, type LoteriaDatabase } from "./schema";
import { withTransaction } from "./transactions";

/** Install once, atomically. Future edits/deletions never trigger a reset. */
export function installStarterTables(database: LoteriaDatabase) {
  return withTransaction(database, ["tables", "counters"], "readwrite", async (transaction) => {
    const counters = transaction.objectStore("counters");
    if (await counters.get(starterTablesKey)) return false;
    const tables = transaction.objectStore("tables");
    await tables.clear();
    const now = new Date().toISOString();
    for (const [index, layout] of starterTables.entries()) {
      const cells = [...layout];
      await tables.put({
        id: index + 1, name: `Tabla ${index + 1}`, cells, setKey: canonicalSetKey(cells),
        revision: 1, createdAt: now, updatedAt: now,
      });
    }
    await counters.put({ key: starterTablesKey, nextNumber: 27 });
    return true;
  });
}
