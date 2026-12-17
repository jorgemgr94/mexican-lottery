import type { SimulationRecord, TableSnapshot } from "@/storage/schema";
import type { FinishResult } from "./finish";

type PairTotal = SimulationRecord["pairTotals"][number];

function comparePairs(left: PairTotal, right: PairTotal) {
  return right.count - left.count || left.lowerId - right.lowerId || left.higherId - right.higherId;
}

export function tableStatistics(eligible: readonly TableSnapshot[]) {
  const tableTotals = eligible.map(({ id }) => ({ tableId: id, appearances: 0, wins: 0, ties: 0 }));
  const byId = new Map(tableTotals.map((row) => [row.tableId, row]));
  const pairs = new Map<number, Map<number, PairTotal>>();

  return {
    tableTotals,
    pairTotals: () => Array.from(pairs.values()).flatMap((row) => [...row.values()]).sort(comparePairs),
    record(participants: readonly { id: number }[], { finishers, winnerId }: FinishResult) {
      for (const { id } of participants) byId.get(id)!.appearances += 1;
      byId.get(winnerId)!.wins += 1;
      if (finishers.length < 2) return;

      // The shared finish resolver supplies IDs in ascending order.
      for (const [index, lowerId] of finishers.entries()) {
        byId.get(lowerId)!.ties += 1;
        for (let second = index + 1; second < finishers.length; second += 1) {
          const higherId = finishers[second];
          let row = pairs.get(lowerId);
          if (!row) pairs.set(lowerId, row = new Map());
          const pair = row.get(higherId);
          if (pair) pair.count += 1;
          else row.set(higherId, { lowerId, higherId, count: 1 });
        }
      }
    },
  };
}

export function rankedPairs(pairs: readonly PairTotal[], tables: readonly TableSnapshot[]) {
  const cells = new Map(tables.map(({ id, cells }) => [id, new Set(cells)]));
  return pairs.toSorted(comparePairs).map((pair) => ({
    ...pair,
    shared: [...cells.get(pair.lowerId)!].filter((number) => cells.get(pair.higherId)!.has(number))
      .sort((first, second) => first - second),
  }));
}
