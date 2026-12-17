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
  tables: readonly { id: number; cells: readonly number[] }[],
  deck: readonly number[],
): GameState {
  if (!isDeck(deck)) throw new RangeError("Invalid round deck");
  const participants = selectParticipants(tables, new Set(tables.map(({ id }) => id)));
  return { participants, drawn: [], remaining: [...deck] };
}

export function deriveMarks(table: TableSnapshot, drawn: ReadonlySet<number>): Set<number> {
  return new Set(table.cells.filter((number) => drawn.has(number)));
}

export function advanceGame(current: GameState, freshDeck: () => readonly number[]): GameStep {
  const previousDraws = new Set(current.drawn);
  const next = current.remaining[0];
  if (!isCardNumber(next) || previousDraws.has(next)
    || current.participants.some(({ cells }) => cells.every((number) => previousDraws.has(number)))) {
    throw new RangeError("The round cannot advance");
  }

  previousDraws.add(next);
  const state = {
    participants: current.participants,
    drawn: [...current.drawn, next],
    remaining: current.remaining.slice(1),
  };
  const finishers = state.participants
    .filter(({ cells }) => cells.every((number) => previousDraws.has(number)))
    .map(({ id }) => id);
  return finishers.length
    ? { status: "finished", state, result: resolveFinish(finishers, freshDeck) }
    : { status: "active", state };
}
