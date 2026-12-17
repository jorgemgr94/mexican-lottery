import type { SimulationRecord } from "@/storage/schema";
import { deckSize } from "./collection";

export function drawStatistics() {
  const completionCounts = { one: 0, two: 0, threeOrMore: 0 };
  const regularDraws = { min: deckSize, sum: 0, max: 0 };

  return {
    completionCounts,
    regularDraws,
    record(draws: number, finishers: number) {
      const group: keyof SimulationRecord["completionCounts"] =
        finishers === 1 ? "one" : finishers === 2 ? "two" : "threeOrMore";
      completionCounts[group] += 1;
      regularDraws.min = Math.min(regularDraws.min, draws);
      regularDraws.max = Math.max(regularDraws.max, draws);
      regularDraws.sum += draws;
    },
  };
}
