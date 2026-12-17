import { expect, test } from "vitest";
import { advanceGame, startGame } from "@/domain/game";
import { runSimulation } from "@/domain/simulate";
import { makeSimulationConfig, makeSampler } from "@/domain/simulationSettings";
import { comparison, interactiveRound, layouts } from "../fixtures/loteria";

test("settings accept integer boundary rounds and limit group size by mode and eligibility", () => {
  const tables = [layouts.A, layouts.B];
  for (const rounds of [1, 100_000]) {
    expect(makeSimulationConfig({ mode: "fixed", rounds, groupSize: 2 }, tables).ok).toBe(true);
  }
  for (const rounds of [0, -1, 1.5, 100_001, NaN]) {
    expect(makeSimulationConfig({ mode: "fixed", rounds, groupSize: 2 }, tables))
      .toEqual({ ok: false, code: "INVALID_SETTINGS" });
  }
  expect(makeSimulationConfig({ mode: "random", rounds: 1, groupSize: 3 }, tables).ok).toBe(false);
  expect(makeSimulationConfig({ mode: "fixed", rounds: 1, groupSize: 2 }, comparison.tables).ok).toBe(false);
  expect(makeSimulationConfig({ mode: "random", rounds: 1, groupSize: 2 }, [layouts.A, layouts.A]))
    .toEqual({ ok: false, code: "INVALID_TABLES" });
  const large = Array.from({ length: 60 }, (_, index) => ({ ...layouts.A, id: index + 1 }));
  expect(makeSimulationConfig({ mode: "random", rounds: 1, groupSize: 54 }, large).ok).toBe(true);
  expect(makeSimulationConfig({ mode: "random", rounds: 1, groupSize: 55 }, large).ok).toBe(false);
});

test("partial shuffle samples without replacement and resets before each round", () => {
  const original = Array.from({ length: 60 }, (_, index) => index + 1);
  const last = makeSampler(original, 3, (bound) => bound - 1);
  expect(last()).toEqual([60, 1, 2]);
  expect(last()).toEqual([60, 1, 2]);
  expect(new Set(last()).size).toBe(3);
  expect(original[0]).toBe(1);
  expect(() => makeSampler(original, 2, (bound) => bound)()).toThrow(RangeError);
});

test("the A/B fixture and all A/B/C cases match interactive outcomes before aggregation", () => {
  for (const [tables, fixtures] of [
    [interactiveRound.tables, [interactiveRound]],
    [comparison.tables, comparison.rounds],
  ] as const) {
    const config = makeSimulationConfig({ mode: "fixed", rounds: fixtures.length, groupSize: tables.length }, tables);
    if (!config.ok) throw new Error(config.code);
    const observed: unknown[] = [];
    runSimulation(config.value, {
      regularDeck: (index) => fixtures[index].regular,
      tiebreakDeck: (index) => fixtures[index].tiebreak,
      onRound: (round) => { observed.push(round); },
    });

    const expected = fixtures.map((fixture) => {
      let state = startGame(tables, fixture.regular);
      for (let count = 1; count < fixture.expected.draws; count += 1) {
        const step = advanceGame(state, () => fixture.tiebreak);
        expect(step.status).toBe("active");
        state = step.state;
      }
      const last = advanceGame(state, () => fixture.tiebreak);
      if (last.status !== "finished") throw new Error("Expected a finisher");
      const outcome = { draws: last.state.drawn.length, completingCard: last.state.drawn.at(-1), ...last.result };
      expect(outcome).toEqual({ ...fixture.expected, completingCard: 16 });
      return outcome;
    });
    expect(observed).toEqual(expected);
  }
});

test("shared draw tracking handles the mask boundary and the highest deck number", () => {
  const cells = [...layouts.A.cells.slice(0, 12), 31, 32, 33, 54];
  const deck = [...cells, ...Array.from({ length: 54 }, (_, index) => index + 1).filter((number) => !cells.includes(number))];
  const tables = [{ id: 1, cells }, layouts.B];
  const config = makeSimulationConfig({ mode: "fixed", rounds: 1, groupSize: 2 }, tables);
  if (!config.ok) throw new Error(config.code);
  const summary = runSimulation(config.value, { regularDeck: () => deck });
  expect(summary.regularDraws).toEqual({ min: 16, max: 16, sum: 16 });
  expect(summary.tableTotals[0].wins).toBe(1);
});
