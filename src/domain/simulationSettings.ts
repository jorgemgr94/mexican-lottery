import type { SimulationRecord, TableSnapshot } from "@/storage/schema";
import type { BoundedIndex } from "./deck";
import { makeSnapshots } from "./snapshots";

export const maxSimulationRounds = 100_000;
export const maxGroupSize = 54;

export type SimulationSettings = SimulationRecord["settings"];
export type SimulationConfig = { settings: SimulationSettings; eligibleTables: TableSnapshot[] };

export function validRoundCount(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= maxSimulationRounds;
}

export function validGroupSize(value: number) {
  return Number.isInteger(value) && value >= 2 && value <= maxGroupSize;
}

export function makeSimulationConfig(settings: unknown, tables: unknown):
  | { ok: true; value: SimulationConfig }
  | { ok: false; code: "INVALID_SETTINGS" | "INVALID_TABLES" } {
  const values = settings as Partial<SimulationSettings> | null;
  if (!values || (values.mode !== "fixed" && values.mode !== "random")
    || typeof values.rounds !== "number" || !validRoundCount(values.rounds)
    || typeof values.groupSize !== "number" || !validGroupSize(values.groupSize)) {
    return { ok: false, code: "INVALID_SETTINGS" };
  }

  if (!Array.isArray(tables)) return { ok: false, code: "INVALID_TABLES" };
  const { mode, rounds, groupSize } = values;
  if (groupSize > tables.length || (mode === "fixed" && groupSize !== tables.length)) {
    return { ok: false, code: "INVALID_SETTINGS" };
  }

  try {
    return { ok: true, value: { settings: { mode, rounds, groupSize }, eligibleTables: makeSnapshots(tables) } };
  } catch {
    return { ok: false, code: "INVALID_TABLES" };
  }
}

export function makeSampler<T>(eligible: readonly T[], size: number, index: BoundedIndex): () => T[] {
  if (!validGroupSize(size) || size > eligible.length) throw new RangeError("Invalid sample size");
  const pool = [...eligible];
  const swaps: number[] = [];

  return () => {
    try {
      for (let slot = 0; slot < size; slot += 1) {
        const bound = pool.length - slot;
        const offset = index(bound);
        if (!Number.isInteger(offset) || offset < 0 || offset >= bound) throw new RangeError("Invalid sample index");
        const pick = slot + offset;
        swaps.push(pick);
        [pool[slot], pool[pick]] = [pool[pick], pool[slot]];
      }
      return pool.slice(0, size);
    } finally {
      for (let slot = swaps.length - 1; slot >= 0; slot -= 1) {
        const pick = swaps[slot];
        [pool[slot], pool[pick]] = [pool[pick], pool[slot]];
      }
      swaps.length = 0;
    }
  };
}
