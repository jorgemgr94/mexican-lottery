import type { RoundRecord } from "@/storage/schema";
import { isDeck } from "./deck";

export type FinishResult = Pick<RoundRecord, "finishers" | "tiebreak" | "winnerId">;

export function resolveFinish(finisherIds: readonly number[], freshDeck: () => readonly number[]): FinishResult {
  const finishers = finisherIds.toSorted((left, right) => left - right);
  if (finishers.length === 0) throw new RangeError("A finished round needs a finisher");
  if (finishers.length === 1) return { finishers, tiebreak: [], winnerId: finishers[0] };

  const deck = freshDeck();
  if (!isDeck(deck)) throw new RangeError("Invalid tiebreak deck");
  const tiebreak = finishers.map((tableId, index) => ({ tableId, cardNumber: deck[index] }));
  const winner = tiebreak.reduce((best, entry) => entry.cardNumber > best.cardNumber ? entry : best);
  return { finishers, tiebreak, winnerId: winner.tableId };
}
