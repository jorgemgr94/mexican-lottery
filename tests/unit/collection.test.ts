import { expect, test } from "vitest";
import { canonicalSetKey, isCardNumber, isCardName, validateLayout } from "@/domain/collection";
import { makeSnapshots, selectParticipants, toggleSelection } from "@/domain/snapshots";
import { layouts } from "../fixtures/loteria";

test("accepts fixed deck numbers and nonblank names", () => {
  expect([1, 54].every(isCardNumber)).toBe(true);
  expect([0, 55, 1.5, NaN, Infinity, "7", null].some(isCardNumber)).toBe(false);
  expect(isCardName(" Blue Moon ")).toBe(true);
  expect(isCardName(" \n\t ")).toBe(false);
  expect(isCardName(undefined)).toBe(false);
});

test("identifies every missing, repeated and invalid cell", () => {
  const draft = [...layouts.A.cells];
  const cells: unknown[] = [null, 3, 3, 55, ...draft.slice(4, 15)];
  expect(validateLayout(cells)).toEqual({ ok: false, issues: {
    0: "missing", 1: "repeated", 2: "repeated", 3: "invalid", 15: "missing",
  } });
  expect(validateLayout([...draft, 17])).toMatchObject({ ok: false });
  expect(validateLayout(draft)).toEqual({ ok: true, cells: draft, setKey: canonicalSetKey(draft) });
});

test("canonical keys ignore order and snapshots copy cells and sort by ID", () => {
  const numbers = [...layouts.A.cells];
  expect(canonicalSetKey(numbers.toReversed())).toBe(canonicalSetKey(numbers));
  expect(canonicalSetKey(numbers)).not.toBe(canonicalSetKey(layouts.B.cells));
  const snapshots = makeSnapshots([layouts.B, { id: 1, cells: numbers }]);
  numbers.reverse();
  expect(snapshots).toEqual([layouts.A, layouts.B]);
  expect(() => makeSnapshots([layouts.A, layouts.A])).toThrow();
  const selected = new Set([2]);
  expect(toggleSelection(selected, 1)).toEqual(new Set([2, 1]));
  expect(toggleSelection(selected, 2)).toEqual(new Set());
  expect(selected).toEqual(new Set([2]));
});

test("selects current participants in ID order and rejects invalid selection sizes and missing IDs", () => {
  expect(selectParticipants([layouts.B, layouts.A, layouts.C], new Set([2, 1]))).toEqual([layouts.A, layouts.B]);
  expect(() => selectParticipants([layouts.A], new Set([1]))).toThrow();
  expect(() => selectParticipants([layouts.A], new Set([1, 2]))).toThrow();
  expect(() => selectParticipants([], new Set(Array.from({ length: 55 }, (_, index) => index + 1)))).toThrow();
});
