import { expect } from "@playwright/test";
import { test } from "./empty-collection";
import { activeFixture, writeRoundFixtures } from "./round-fixtures";
import { rankTables } from "../../src/domain/rankTables";

test("ranks 54 upright boards, scrolls independently, enlarges and preserves language", async ({ page }) => {
  await page.goto("/cards");
  await expect(page.getByRole("list", { name: "Card library" })).toBeVisible();
  const active = activeFixture(Array.from({ length: 54 }, (_, i) => i + 1), 4);
  active.participants = Array.from({ length: 54 }, (_, i) => ({
    id: i + 1, cells: Array.from({ length: 16 }, (_, j) => (i + j) % 54 + 1),
  }));
  await writeRoundFixtures(page, { active });
  await page.goto("/rounds/play");
  const list = page.getByRole("region", { name: "Tables by marked cards" });
  await expect(list.getByRole("button")).toHaveCount(54);
  const cards = list.locator("section");
  const expected = rankTables(active.participants, active.drawn).map(({ table }) => String(table.id));
  expect(await cards.locator("h2").allTextContents()).toEqual(expected.map((id) => `Table ${id}`));
  const board = await cards.first().boundingBox();
  expect(board!.width).toBeGreaterThanOrEqual(160);
  expect(board!.width / board!.height).toBeCloseTo(.6, 1);
  const draw = page.getByRole("button", { name: "Draw card", exact: true });
  const before = await draw.boundingBox();
  await list.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  expect((await draw.boundingBox())!.y).toBe(before!.y);
  const enlarge = list.getByRole("button").last();
  await enlarge.click();
  await expect(page.getByRole("dialog").getByRole("list")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(enlarge).toBeFocused();
  await draw.click();
  await expect(page.getByText("5 drawn", { exact: true })).toBeVisible();
  await expect(list).toHaveJSProperty("scrollTop", 0);
  const after = rankTables(active.participants, [1, 2, 3, 4, 5]).map(({ table }) => `Table ${table.id}`);
  expect(await cards.locator("h2").allTextContents()).toEqual(after);
  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(page.getByRole("region", { name: "Tablas por número de cartas marcadas" }).getByRole("button")).toHaveCount(54);
  await page.reload();
  await expect(page.getByRole("button", { name: "Sacar carta", exact: true })).toBeVisible();
});
