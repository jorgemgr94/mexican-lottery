import { expect, test, vi } from "vitest";
import { isDeck, shuffleDeck } from "@/domain/deck";
import { advanceGame, deriveMarks, startGame } from "@/domain/game";
import { comparison, interactiveRound, layouts } from "../fixtures/loteria";

test("Fisher–Yates requests each descending bound and rejects invalid index sources and decks", () => {
  const index = vi.fn((bound: number) => bound - 1);
  const deck = shuffleDeck(index);
  expect(deck).toEqual(Array.from({ length: 54 }, (_, position) => position + 1));
  expect(index.mock.calls.flat()).toEqual(Array.from({ length: 53 }, (_, position) => 54 - position));
  expect(shuffleDeck(() => 0)).toEqual([...deck.slice(1), 1]);
  expect(() => shuffleDeck((bound) => bound)).toThrow(RangeError);
  expect(() => shuffleDeck(() => .5)).toThrow(RangeError);
  expect(isDeck([55, ...deck.slice(1)])).toBe(false);
  expect(isDeck([2, ...deck.slice(1)])).toBe(false);
  expect(isDeck(deck.slice(1))).toBe(false);
  expect(() => startGame(interactiveRound.tables, [2, ...deck.slice(1)])).toThrow();
  expect(() => startGame([layouts.A, layouts.A], deck)).toThrow();
  expect(() => startGame([layouts.A], deck)).toThrow();
});

test("draw 17 marks every simultaneous finisher and runs a fresh tiebreak in ID order", () => {
  const source = vi.fn(() => interactiveRound.tiebreak);
  let state = startGame([layouts.B, layouts.A], interactiveRound.regular);
  for (let draw = 1; draw <= 16; draw += 1) {
    const step = advanceGame(state, source);
    expect(step.status).toBe("active");
    state = step.state;
  }
  expect([...deriveMarks(state.participants[0], new Set(state.drawn))]).toHaveLength(15);
  expect([...deriveMarks(state.participants[1], new Set(state.drawn))]).toHaveLength(15);
  expect(source).not.toHaveBeenCalled();
  const step = advanceGame(state, source);
  expect(step).toMatchObject({
    status: "finished",
    result: { finishers: [1, 2], tiebreak: interactiveRound.expected.tiebreak, winnerId: 2 },
  });
  expect(step.state.drawn).toEqual(interactiveRound.regular.slice(0, 17));
  expect(new Set(step.state.drawn).size).toBe(17);
  expect(step.state.drawn).toContain(8);
  expect(source).toHaveBeenCalledOnce();
  expect(() => advanceGame(step.state, source)).toThrow();
  expect(() => advanceGame(state, () => [8, 42])).toThrow();
});

test("a sole finisher wins directly and a three-way finish gives each table a distinct tiebreak card", () => {
  for (const fixture of [comparison.rounds[0], comparison.rounds[2]]) {
    const source = vi.fn(() => fixture.tiebreak);
    let state = startGame(comparison.tables, fixture.regular);
    for (let draw = 1; draw < fixture.expected.draws; draw += 1) state = advanceGame(state, source).state;
    const step = advanceGame(state, source);
    const { finishers, tiebreak, winnerId } = fixture.expected;
    expect(step).toMatchObject({ status: "finished", result: { finishers, tiebreak, winnerId } });
    expect(source).toHaveBeenCalledTimes(finishers.length > 1 ? 1 : 0);
  }
});
