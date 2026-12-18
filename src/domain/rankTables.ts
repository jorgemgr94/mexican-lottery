import type { TableSnapshot } from "@/storage/schema";

/** Display order only. Never changes the persisted participant order. */
export function rankTables(participants: readonly TableSnapshot[], drawn: readonly number[]) {
  const marks = new Set(drawn);
  return participants.map((table) => ({
    table, markedCount: table.cells.filter((number) => marks.has(number)).length,
  })).sort((a, b) => b.markedCount - a.markedCount || a.table.id - b.table.id);
}
