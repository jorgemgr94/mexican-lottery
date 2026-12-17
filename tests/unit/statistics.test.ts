import { expect, test } from "vitest";
import { formatPercent } from "@/i18n/format";
import { runSimulation, validateSummary } from "@/domain/simulate";
import { makeSimulationConfig } from "@/domain/simulationSettings";
import { rankedPairs } from "@/domain/tableStatistics";
import { comparison } from "../fixtures/loteria";

test("computes completion groups, exact draws, wins, ties and ranked shared pairs", () => {
  const config = makeSimulationConfig({ mode: "fixed", rounds: 3, groupSize: 3 }, comparison.tables);
  if (!config.ok) throw new Error(config.code);
  const summary = runSimulation(config.value, {
    regularDeck: (index) => comparison.rounds[index].regular,
    tiebreakDeck: (index) => comparison.rounds[index].tiebreak,
  });
  expect(summary.completionCounts).toEqual(comparison.expected.completionCounts);
  expect(summary.regularDraws).toEqual({ min: 40, sum: 132, max: 48 });
  expect(summary.regularDraws.sum / 3).toBe(44);
  expect(summary.tableTotals).toEqual(comparison.expected.tableTotals);
  expect(rankedPairs(summary.pairTotals.toReversed(), config.value.eligibleTables)).toEqual(comparison.expected.pairTotals);
  expect(formatPercent("en-US", 1 / 3)).toBe("33.33%");
  expect(formatPercent("es-MX", 2 / 3)).toBe("66.67%");
  expect(validateSummary(config.value, summary)).toBe(true);
  expect(validateSummary(config.value, { ...summary, completionCounts: { ...summary.completionCounts, one: 9 } })).toBe(false);
});

test("excludes unobserved pairs and records zero appearances explicitly", () => {
  const config = makeSimulationConfig({ mode: "random", rounds: 1, groupSize: 2 }, comparison.tables);
  if (!config.ok) throw new Error(config.code);
  const result = runSimulation(config.value, {
    index: () => 0,
    regularDeck: () => comparison.rounds[0].regular,
    tiebreakDeck: () => { throw new Error("No tiebreak expected"); },
  });
  expect(result.completionCounts).toEqual({ one: 1, two: 0, threeOrMore: 0 });
  expect(result.pairTotals).toEqual([]);
  expect(result.tableTotals[2]).toEqual({ tableId: 3, appearances: 0, wins: 0, ties: 0 });
});
