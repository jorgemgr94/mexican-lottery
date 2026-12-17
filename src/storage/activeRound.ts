import { isTableId } from "@/domain/collection";
import { shuffleDeck } from "@/domain/deck";
import { startGame } from "@/domain/game";
import {
  activeRoundKey, roundCounterKey, transactionStores, type ActiveRoundRecord, type LoteriaDatabase,
} from "./schema";
import { StorageError, withTransaction } from "./transactions";

export type RoundRevision = Pick<ActiveRoundRecord, "roundNumber" | "revision">;
export type StartRoundResult =
  | { status: "started" | "active"; round: ActiveRoundRecord }
  | { status: "invalid-selection" };

export function freshRoundDeck(): number[] {
  const sample = new Uint32Array(1);
  const sampleSize = 2 ** 32;
  return shuffleDeck((bound) => {
    const limit = sampleSize - (sampleSize % bound);
    do {
      crypto.getRandomValues(sample);
    } while (sample[0] >= limit);
    return sample[0] % bound;
  });
}

export function readActiveRound(database: LoteriaDatabase) {
  return withTransaction(database, transactionStores.cancelRound, "readonly",
    (transaction) => transaction.objectStore("active").get(activeRoundKey));
}

export function startRound(
  database: LoteriaDatabase,
  selected: ReadonlySet<number>,
  deck: () => readonly number[] = freshRoundDeck,
): Promise<StartRoundResult> {
  const ids = [...selected];
  return withTransaction(database, transactionStores.startRound, "readwrite", async (transaction) => {
    const active = transaction.objectStore("active");
    const existing = await active.get(activeRoundKey);
    if (existing) return { status: "active", round: existing };
    if (ids.length < 2 || ids.length > 54 || !ids.every(isTableId)) return { status: "invalid-selection" };

    const tables = await Promise.all(ids.map((id) => transaction.objectStore("tables").get(id)));
    const participants = tables.filter((table) => table !== undefined);
    if (participants.length !== ids.length) return { status: "invalid-selection" };
    const counters = transaction.objectStore("counters");
    const counter = await counters.get(roundCounterKey);
    if (!counter || !isTableId(counter.nextNumber) || !isTableId(counter.nextNumber + 1)) {
      throw new StorageError("unavailable");
    }

    const state = startGame(participants, deck());
    const round: ActiveRoundRecord = {
      ...state, key: activeRoundKey, roundNumber: counter.nextNumber, revision: 0, startedAt: new Date().toISOString(),
    };
    await active.add(round);
    await counters.put({ key: roundCounterKey, nextNumber: counter.nextNumber + 1 });
    return { status: "started", round };
  });
}

export function matchesRound(current: RoundRevision, expected: RoundRevision) {
  return current.roundNumber === expected.roundNumber && current.revision === expected.revision;
}

export function cancelRound(
  database: LoteriaDatabase, expected: RoundRevision,
): Promise<{ status: "cancelled" | "missing" | "stale" }> {
  return withTransaction(database, transactionStores.cancelRound, "readwrite", async (transaction) => {
    const store = transaction.objectStore("active");
    const current = await store.get(activeRoundKey);
    if (!current) return { status: "missing" };
    if (!matchesRound(current, expected)) return { status: "stale" };
    await store.delete(activeRoundKey);
    return { status: "cancelled" };
  });
}
