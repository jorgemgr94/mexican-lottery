import { expect } from "@playwright/test";
import { test } from "./empty-collection";
import { finishedFixture, roundTables, writeRoundFixtures } from "./round-fixtures";

test("shows every shared finisher and original illustrated layouts in the round seven result", async ({ page }) => {
  await page.goto("/rounds/history");
  await expect(page.getByText("No finished rounds yet.")).toBeVisible();
  await writeRoundFixtures(page, { tables: roundTables, rounds: [finishedFixture(7)] });
  await page.reload();
  await expect(page.getByText("Completed together — Table 1 and Table 2")).toBeVisible();
  await page.getByRole("button", { name: "View round 7", exact: true }).click();
  const result = page.getByRole("dialog", { name: "Round 7 result" });
  await expect(result.getByRole("heading", { name: "Completed together — Table 1 and Table 2" })).toBeVisible();
  await expect(result.getByText("Table 2 wins", { exact: true })).toBeVisible();
  await expect(result.getByText("Table 1 · 8", { exact: true })).toBeVisible();
  await expect(result.getByText("Table 2 · 42", { exact: true })).toBeVisible();
  const draws = result.getByRole("list", { name: "Cards in draw order" });
  await expect(draws.getByRole("listitem")).toHaveCount(17);
  await expect(draws.locator("img")).toHaveCount(17);
  const original = result.getByRole("list", { name: "Table 2", exact: true });
  await expect(original.getByRole("listitem")).toHaveCount(16);
  const grid = await original.boundingBox();
  expect(grid!.width / grid!.height).toBeCloseTo(.6, 1);
  await result.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Completaron juntas — Tabla 1 y Tabla 2" })).toBeVisible();
  await expect(page.getByRole("dialog").getByText("Gana la tabla 2", { exact: true })).toBeVisible();
});
