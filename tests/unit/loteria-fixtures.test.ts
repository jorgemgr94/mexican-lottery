import { expect, test } from "vitest";
import { comparison, interactiveRound, layouts, reloadRound } from "../fixtures/loteria";

test("the quickstart decks are full permutations and complete at the stated draw", () => {
  const fullDeck = Array.from({ length: 54 }, (_, index) => index + 1);
  for (const { cells } of Object.values(layouts)) expect(new Set(cells).size).toBe(16);
  const rounds = [interactiveRound, ...comparison.rounds.map((round) => ({ ...round, tables: comparison.tables }))];
  for (const round of rounds) {
    expect([...round.regular].sort((a, b) => a - b)).toEqual(fullDeck);
    expect([...round.tiebreak].sort((a, b) => a - b)).toEqual(fullDeck);
    const finishers = (count: number) => {
      const drawn = new Set(round.regular.slice(0, count));
      return round.tables.filter(({ cells }) => cells.every((number) => drawn.has(number))).map(({ id }) => id);
    };
    expect(finishers(round.expected.draws - 1)).toEqual([]);
    expect(finishers(round.expected.draws)).toEqual(round.expected.finishers);
    expect(round.tiebreak.slice(0, round.expected.tiebreak.length)).toEqual(round.expected.tiebreak.map(({ cardNumber }) => cardNumber));
    const winningAssignment = round.expected.tiebreak.at(-1);
    expect(winningAssignment?.tableId ?? round.expected.finishers[0]).toBe(round.expected.winnerId);
  }
  expect([...reloadRound.regular].sort((a, b) => a - b)).toEqual(fullDeck);
  expect(reloadRound.regular.slice(17, 20)).toEqual(reloadRound.expected.recent);
  expect(reloadRound.regular[20]).toBe(reloadRound.expected.next);
});
