import type { SimulationRecord } from "@/storage/schema";
import { deckSize, tableSize } from "./collection";
import { isDeck, shuffleDeck, type BoundedIndex } from "./deck";
import { drawStatistics } from "./drawStatistics";
import { resolveFinish, type FinishResult } from "./finish";
import { compileTableMasks, createDrawTracker } from "./game";
import { makeSampler, type SimulationConfig } from "./simulationSettings";
import { tableStatistics } from "./tableStatistics";

export type SimulationSummary = Pick<SimulationRecord, "completionCounts" | "regularDraws" | "tableTotals" | "pairTotals">;

type SimulationOptions = {
  index?: BoundedIndex;
  regularDeck?: (round: number) => readonly number[];
  tiebreakDeck?: (round: number) => readonly number[];
  onRound?: (outcome: FinishResult & { draws: number; completingCard: number }) => void;
  onProgress?: (completed: number) => void;
};

const sampleSpace = 2 ** 32;
function randomIndex(bound: number): number {
  const limit = sampleSpace - sampleSpace % bound;
  let sample: number;
  do { sample = Math.floor(Math.random() * sampleSpace); } while (sample >= limit);
  return sample % bound;
}

export function runSimulation(config: SimulationConfig, options: SimulationOptions = {}): SimulationSummary {
  const index = options.index ?? randomIndex;
  const { settings, eligibleTables } = config;
  const pool = compileTableMasks(eligibleTables);
  const choose = settings.mode === "random" ? makeSampler(pool, settings.groupSize, index) : () => pool;
  const draws = drawStatistics();
  const tables = tableStatistics(eligibleTables);

  for (let round = 0; round < settings.rounds; round += 1) {
    const participants = choose();
    const regular = options.regularDeck?.(round) ?? shuffleDeck(index);
    if (options.regularDeck && !isDeck(regular)) throw new RangeError("Invalid regular deck");
    const draw = createDrawTracker(participants);
    for (let position = 0; position < regular.length; position += 1) {
      const completingCard = regular[position];
      const finishers = draw(completingCard);
      if (!finishers) continue;
      const count = position + 1;
      const result = resolveFinish(finishers, () => options.tiebreakDeck?.(round) ?? shuffleDeck(index));
      options.onRound?.({ draws: count, completingCard, ...result });
      draws.record(count, finishers.length);
      tables.record(participants, result);
      break;
    }
    options.onProgress?.(round + 1);
  }

  const summary = {
    completionCounts: draws.completionCounts, regularDraws: draws.regularDraws,
    tableTotals: tables.tableTotals, pairTotals: tables.pairTotals(),
  };
  if (!validateSummary(config, summary)) throw new Error("Simulation totals are inconsistent");
  return summary;
}

function countBetween(value: number, minimum: number, maximum: number) {
  return Number.isSafeInteger(value) && value >= minimum && value <= maximum;
}

export function validateSummary({ settings, eligibleTables }: SimulationConfig, summary: SimulationSummary): boolean {
  const { rounds, groupSize } = settings;
  const { completionCounts: { one, two, threeOrMore }, regularDraws: { min, sum, max }, tableTotals, pairTotals } = summary;
  if (![one, two, threeOrMore].every((count) => countBetween(count, 0, rounds)) || one + two + threeOrMore !== rounds
    || !countBetween(min, tableSize, deckSize) || !countBetween(max, min, deckSize)
    || !countBetween(sum, min * rounds, max * rounds)
    || tableTotals.length !== eligibleTables.length) return false;

  let appearances = 0;
  let wins = 0;
  const ties = new Map<number, number>();
  for (const [index, row] of tableTotals.entries()) {
    if (row.tableId !== eligibleTables[index].id
      || !countBetween(row.appearances, settings.mode === "fixed" ? rounds : 0, rounds)
      || !countBetween(row.wins, 0, row.appearances)
      || !countBetween(row.ties, 0, Math.min(row.appearances, two + threeOrMore))) return false;
    appearances += row.appearances;
    wins += row.wins;
    ties.set(row.tableId, row.ties);
  }
  if (appearances !== rounds * groupSize || wins !== rounds) return false;

  const seen = new Set<string>();
  const paired = new Map<number, number>();
  let pairCount = 0;
  for (const { lowerId, higherId, count } of pairTotals) {
    const key = `${lowerId},${higherId}`;
    if (lowerId >= higherId || seen.has(key)
      || !countBetween(count, 1, Math.min(ties.get(lowerId) ?? 0, ties.get(higherId) ?? 0))) return false;
    seen.add(key);
    pairCount += count;
    paired.set(lowerId, (paired.get(lowerId) ?? 0) + count);
    paired.set(higherId, (paired.get(higherId) ?? 0) + count);
  }
  return pairCount >= two + 3 * threeOrMore
    && pairCount <= two + (groupSize * (groupSize - 1) / 2) * threeOrMore
    && tableTotals.every(({ tableId, ties }) => {
      const count = paired.get(tableId) ?? 0;
      return count >= ties && count <= ties * (groupSize - 1);
    });
}
