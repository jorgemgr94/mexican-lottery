import { unwrap, wrap } from "idb";
import { canonicalSetKey, isTableId, validateLayout, type CellIssues } from "@/domain/collection";
import { transactionStores, type LoteriaDatabase, type TableRecord } from "./schema";
import { withTransaction } from "./transactions";

type ChangedTable = { status: "missing" } | { status: "stale"; table: TableRecord };
export type SaveTableResult =
  | ChangedTable
  | { status: "saved"; table: TableRecord }
  | { status: "invalid"; issues: CellIssues }
  | { status: "duplicate"; id: number };

export function listTables(database: LoteriaDatabase) {
  return withTransaction(database, transactionStores.tables, "readonly", (transaction) =>
    transaction.objectStore("tables").getAll(),
  );
}

export function getTable(database: LoteriaDatabase, id: number) {
  if (!isTableId(id)) return Promise.resolve(undefined);
  return withTransaction(database, transactionStores.tables, "readonly", (transaction) =>
    transaction.objectStore("tables").get(id),
  );
}

export async function createTable(
  database: LoteriaDatabase,
  draft: readonly unknown[],
): Promise<SaveTableResult> {
  const validated = validateLayout(draft);
  if (!validated.ok) return { status: "invalid", issues: validated.issues };

  return withTransaction(database, transactionStores.tables, "readwrite", async (transaction) => {
    const store = transaction.objectStore("tables");
    const duplicate = (await store.getAll()).find(({ cells }) => canonicalSetKey(cells) === validated.setKey);
    if (duplicate) return { status: "duplicate", id: duplicate.id };

    const now = new Date().toISOString();
    const record = {
      cells: validated.cells,
      setKey: validated.setKey,
      revision: 1,
      createdAt: now,
      updatedAt: now,
    } satisfies Omit<TableRecord, "id">;
    // The inline auto-increment key is injected by IndexedDB on insert.
    const id = await wrap(unwrap(store).add(record));
    if (!isTableId(id)) throw new Error("Invalid generated table ID");
    return { status: "saved", table: { ...record, id } };
  });
}

export async function updateTable(
  database: LoteriaDatabase,
  id: number,
  revision: number,
  draft: readonly unknown[],
): Promise<SaveTableResult> {
  if (!isTableId(id)) return { status: "missing" };
  const validated = validateLayout(draft);
  if (!validated.ok) return { status: "invalid", issues: validated.issues };

  return withTransaction(database, transactionStores.tables, "readwrite", async (transaction) => {
    const store = transaction.objectStore("tables");
    const previous = await store.get(id);
    if (!previous) return { status: "missing" };
    if (previous.revision !== revision) return { status: "stale", table: previous };
    const duplicate = (await store.getAll()).find(
      (table) => table.id !== id && canonicalSetKey(table.cells) === validated.setKey,
    );
    if (duplicate) return { status: "duplicate", id: duplicate.id };

    const table = {
      ...previous,
      cells: validated.cells,
      setKey: validated.setKey,
      revision: previous.revision + 1,
      updatedAt: new Date().toISOString(),
    };
    await store.put(table);
    return { status: "saved", table };
  });
}

export async function deleteTable(
  database: LoteriaDatabase,
  id: number,
  revision: number,
): Promise<ChangedTable | { status: "deleted" }> {
  if (!isTableId(id)) return { status: "missing" };

  return withTransaction(database, transactionStores.tables, "readwrite", async (transaction) => {
    const store = transaction.objectStore("tables");
    const current = await store.get(id);
    if (!current) return { status: "missing" };
    if (current.revision !== revision) return { status: "stale", table: current };
    await store.delete(id);
    return { status: "deleted" };
  });
}
