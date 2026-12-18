import { expect, test } from "vitest";
import { matchesCard } from "../../src/domain/cardSearch";

test("finds traditional and custom names without accents and matches exact numbers", () => {
  expect(matchesCard(54, "Ranita", " rana ")).toBe(true);
  expect(matchesCard(54, "Ranita", "ranita")).toBe(true);
  expect(matchesCard(4, undefined, "catrin")).toBe(true);
  expect(matchesCard(54, undefined, "54")).toBe(true);
  expect(matchesCard(54, undefined, "5")).toBe(false);
});
