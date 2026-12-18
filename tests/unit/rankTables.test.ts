import { expect, test } from "vitest";
import { rankTables } from "../../src/domain/rankTables";

test("ranks marks descending and IDs ascending without mutating snapshots", () => {
  const tables = [{ id: 3, cells: [2, 3] }, { id: 2, cells: [1, 2] }, { id: 1, cells: [1, 4] }];
  const original = structuredClone(tables);
  expect(rankTables(tables, [1, 2]).map(({ table, markedCount }) => [table.id, markedCount])).toEqual([[2, 2], [1, 1], [3, 1]]);
  expect(rankTables(tables, []).map(({ table }) => table.id)).toEqual([1, 2, 3]);
  expect(tables).toEqual(original);
});
