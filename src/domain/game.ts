import type { TableSnapshot } from "@/storage/schema";
import { isCardNumber } from "./collection";
import { isDeck } from "./deck";
import { resolveFinish, type FinishResult } from "./finish";
import { selectParticipants } from "./snapshots";

export type GameState = {
  participants: TableSnapshot[];
  drawn: number[];
  remaining: number[];
};

type GameStep =
  | { status: "active"; state: GameState }
  | { status: "finished"; state: GameState; result: FinishResult };

export function startGame(
  tables: readonly { id: number; cells: readonly number[]; name?: string }[],
  deck: readonly number[],
): GameState {
  if (!isDeck(deck)) throw new RangeError("Invalid round deck");
  const participants = selectParticipants(tables, new Set(tables.map(({ id }) => id)));
  return { participants, drawn: [], remaining: [...deck] };
}

export function deriveMarks(table: TableSnapshot, drawn: ReadonlySet<number>): Set<number> {
  return new Set(table.cells.filter((number) => drawn.has(number)));
}

type TableMask = { id: number; low: number; high: number };

export function compileTableMasks(tables: readonly TableSnapshot[]): TableMask[] {
  return tables.map(({ id, cells }) => {
    let low = 0;
    let high = 0;
    for (const number of cells) {
      if (number <= 32) low |= 1 << (number - 1);
      else high |= 1 << (number - 33);
    }
    return { id, low, high };
  });
}

// Track the same first-completion transition in both interactive and batched play.
export function createDrawTracker(tables: readonly TableMask[], previous: readonly number[] = []) {
  let low = 0;
  let high = 0;
  let finished = false;

  function mark(number: number) {
    if (!isCardNumber(number) || finished) throw new RangeError("The round cannot advance");
    if (number <= 32) {
      const bit = 1 << (number - 1);
      if (low & bit) throw new RangeError("The card was already drawn");
      low |= bit;
    } else {
      const bit = 1 << (number - 33);
      if (high & bit) throw new RangeError("The card was already drawn");
      high |= bit;
    }
  }

  for (const number of previous) mark(number);
  if (previous.length) {
    finished = tables.some((table) => (low & table.low) === table.low && (high & table.high) === table.high);
  }

  return (number: number) => {
    mark(number);
    let finishers: number[] | undefined;
    for (const table of tables) {
      if ((low & table.low) === table.low && (high & table.high) === table.high) {
        (finishers ??= []).push(table.id);
      }
    }
    finished = finishers !== undefined;
    return finishers;
  };
}

export function advanceGame(current: GameState, freshDeck: () => readonly number[]): GameStep {
  const next = current.remaining[0];
  const finishers = createDrawTracker(compileTableMasks(current.participants), current.drawn)(next);
  const state = {
    participants: current.participants,
    drawn: [...current.drawn, next],
    remaining: current.remaining.slice(1),
  };
  return finishers
    ? { status: "finished", state, result: resolveFinish(finishers, freshDeck) }
    : { status: "active", state };
}
