import type { TableSnapshot } from "@/storage/schema";
import { isTableId, validateLayout } from "./collection";

type SnapshotSource = { id: number; cells: readonly number[]; name?: string };

export function makeSnapshots(tables: readonly SnapshotSource[]): TableSnapshot[] {
  const ids = new Set<number>();
  const snapshots = tables.map(({ id, cells, name }) => {
    const validated = validateLayout(cells);
    if (!isTableId(id) || ids.has(id) || !validated.ok) throw new RangeError("Invalid table snapshot");
    ids.add(id);
    return { id, cells: validated.cells, ...(name ? { name } : {}) };
  });
  return snapshots.sort((left, right) => left.id - right.id);
}

export function toggleSelection(selected: ReadonlySet<number>, id: number): Set<number> {
  const next = new Set(selected);
  if (!next.delete(id)) next.add(id);
  return next;
}

export function selectParticipants(tables: readonly SnapshotSource[], selected: ReadonlySet<number>): TableSnapshot[] {
  if (selected.size < 2 || selected.size > 54) throw new RangeError("Select between 2 and 54 tables");
  const participants = tables.filter(({ id }) => selected.has(id));
  if (participants.length !== selected.size) throw new RangeError("Selected tables no longer match the collection");
  return makeSnapshots(participants);
}
