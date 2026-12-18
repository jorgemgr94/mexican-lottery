import { expect } from "@playwright/test";
import { test } from "./empty-collection";
import { readRoundFixtures, finishedFixture, roundTables, writeRoundFixtures } from "./round-fixtures";

test("reopens snapshots and deletes only confirmed round numbers through language changes", async ({ page, context }) => {
  await page.goto("/rounds/history");
  await expect(page.getByText("No finished rounds yet.")).toBeVisible();
  await writeRoundFixtures(page, {
    tables: roundTables, rounds: [finishedFixture(1), finishedFixture(2), finishedFixture(3)],
  });
  await page.reload();
  await page.getByRole("button", { name: "View round 1", exact: true }).click();
  let summary = page.getByRole("dialog", { name: "Round 1 result" });
  const table = summary.getByRole("list", { name: "Table 1" });
  const original = await table.textContent();
  expect(original).toContain("Card 1");
  await summary.getByRole("button", { name: "Close" }).click();

  const other = await context.newPage();
  await other.goto("/rounds/history");
  await expect(other.getByRole("button", { name: "View round 1", exact: true })).toBeVisible();
  const a = roundTables[0];
  await writeRoundFixtures(other, {
    tables: [{ ...a, cells: a.cells.toReversed(), revision: a.revision + 1 }], deleteTables: [2],
  });
  await page.reload();
  await page.getByRole("button", { name: "View round 1", exact: true }).click();
  summary = page.getByRole("dialog", { name: "Round 1 result" });
  expect(await summary.getByRole("list", { name: "Table 1" }).textContent()).toBe(original);
  await expect(summary.getByRole("list", { name: "Table 2" })).toBeVisible();
  await summary.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "Delete round 1", exact: true }).click();
  const prompt = page.getByRole("dialog");
  await prompt.getByRole("button", { name: "Keep history" }).click();
  await expect(page.getByRole("button", { name: "View round 1", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete round 1", exact: true }).click();
  await prompt.getByRole("button", { name: "Delete round", exact: true }).click();
  await expect(page.getByRole("button", { name: "View round 1", exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "Delete all rounds" }).click();
  await expect(prompt).toHaveAccessibleDescription(/2 finished rounds/);
  await writeRoundFixtures(other, { rounds: [finishedFixture(4)] });
  await prompt.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(prompt).toHaveAccessibleDescription(/2 partidas terminadas/);
  await prompt.getByRole("button", { name: "Eliminar todas las partidas" }).click();
  await expect(page.getByRole("button", { name: "Ver partida 4" })).toBeVisible();
  expect((await readRoundFixtures(page)).rounds).toEqual([finishedFixture(4)]);
});
