import { canonicalSetKey } from "@/domain/collection";
import { starterTables } from "@/domain/starterTables";
import { legacyStarterTablesKey, starterTablesKey, type LoteriaDatabase } from "./schema";
import { withTransaction } from "./transactions";

/** Install once, atomically. Future edits/deletions never trigger a reset. */
export function installStarterTables(database: LoteriaDatabase) {
  return withTransaction(database, ["tables", "counters"], "readwrite", async (transaction) => {
    const counters = transaction.objectStore("counters");
    if (await counters.get(starterTablesKey)) return false;
    const tables = transaction.objectStore("tables");
    const existing = await tables.getAll();
    // Remove only the numbered starter slots before inserting the new layouts.
    for (const { id } of existing) {
      if (id <= starterTables.length) await tables.delete(id);
    }
    const now = new Date().toISOString();
    for (const [index, layout] of starterTables.entries()) {
      const cells = [...layout];
      const id = index + 1;
      const previous = existing.find((table) => table.id === id);
      const canonicalKey = canonicalSetKey(cells);
      // A previously saved duplicate above the starter range remains intact.
      const duplicate = await tables.index("setKey").getKey(canonicalKey);
      const setKey = duplicate === undefined ? canonicalKey : `${canonicalKey}|starter-${id}`;
      await tables.put({
        id,
        name: `Tabla ${id}`,
        cells,
        setKey,
        revision: (previous?.revision ?? 0) + 1,
        createdAt: previous?.createdAt ?? now,
        updatedAt: now,
      });
    }
    // Keep the original marker so an older app version will not reset the collection.
    await counters.put({ key: legacyStarterTablesKey, nextNumber: 27 });
    await counters.put({ key: starterTablesKey, nextNumber: 27 });
    return true;
  });
}
