import { expect } from "@playwright/test";
import { test } from "./empty-collection";
import { comparisonFixture, historyRecords } from "./history-fixtures";
import { finishedFixture, roundTables, writeRoundFixtures } from "./round-fixtures";
import { committedLanguage } from "./storage-helpers";

test("keeps both saved results immutable across collection edits, stale tabs and origins", async ({ page, context }) => {
  await page.goto("/tables");
  await expect(page.getByText("No saved tables yet.")).toBeVisible();
  const round = finishedFixture(1);
  const comparison = comparisonFixture(1);
  await writeRoundFixtures(page, { tables: roundTables, rounds: [round] });
  await historyRecords(page, { simulations: [comparison] });

  const other = await context.newPage();
  await other.goto("/tables/1");
  await expect(other.getByRole("heading", { name: "Edit table 1" })).toBeVisible();
  const table = roundTables[0];
  await writeRoundFixtures(other, {
    tables: [{ ...table, cells: table.cells.toReversed(), revision: table.revision + 1 }],
  });
  await other.goto("/tables/2");
  await other.getByRole("button", { name: "Delete table", exact: true }).click();
  await other.getByRole("dialog").getByRole("button", { name: "Delete table", exact: true }).click();
  await expect(other).toHaveURL(/\/tables$/);

  await page.goto("/rounds/history");
  await page.getByRole("button", { name: "View round 1" }).click();
  let result = page.getByRole("dialog");
  await expect(result.getByText("Table 2 wins")).toBeVisible();
  await expect(result.getByRole("list", { name: "Table 1", exact: true }).getByRole("listitem").first()).toContainText("Card 1");
  await expect(result.getByRole("list", { name: "Table 2", exact: true })).toBeVisible();
  await page.goto("/simulations/history");
  await page.getByRole("button", { name: "View comparison" }).click();
  result = page.getByRole("dialog");
  await result.getByText("Original table layouts", { exact: true }).click();
  await expect(result.getByRole("list", { name: "Table 1", exact: true }).getByRole("listitem").first()).toContainText("Card 1");
  await expect(result.getByRole("list", { name: "Table 2", exact: true })).toBeVisible();
  expect(await historyRecords(page)).toEqual({ rounds: [round], simulations: [comparison] });

  const isolated = new URL(page.url());
  isolated.hostname = isolated.hostname === "localhost" ? "127.0.0.1" : "localhost";
  isolated.pathname = "/tables";
  await other.goto(isolated.href);
  await expect(other.getByText("26 saved tables", { exact: true })).toBeVisible();
  expect(await historyRecords(other)).toEqual({ rounds: [], simulations: [] });
  await page.reload();
  await expect(page.getByRole("button", { name: "View comparison" })).toBeVisible();
  expect(await historyRecords(page)).toEqual({ rounds: [round], simulations: [comparison] });
});

for (const scenario of [
  { path: "/rounds/history", route: "rounds", remove: "Delete all rounds", keep: "Keep history",
    confirm: "Eliminar todas las partidas", count: /2 finished rounds/, translated: /2 partidas terminadas/ },
  { path: "/simulations/history", route: "simulations", remove: "Delete all comparisons", keep: "Keep comparison",
    confirm: "Eliminar todas las comparaciones", count: /2 saved comparisons/, translated: /2 comparaciones guardadas/ },
] as const) {
  test(`deletes only captured ${scenario.route} when one entry vanishes and a late entry arrives`, async ({ page, context }) => {
    await page.goto(scenario.path);
    await expect(page.getByText(/No finished rounds yet|No saved comparisons yet/)).toBeVisible();
    const rounds = [finishedFixture(1), finishedFixture(2)];
    const simulations = [comparisonFixture(1), comparisonFixture(2)];
    await writeRoundFixtures(page, { rounds });
    await historyRecords(page, { simulations });
    await page.reload();
    const remove = page.getByRole("button", { name: scenario.remove });
    await remove.click();
    const prompt = page.getByRole("dialog");
    await expect(prompt).toHaveAccessibleDescription(scenario.count);
    await prompt.getByRole("button", { name: scenario.keep }).click();
    await expect(remove).toBeFocused();
    expect(await historyRecords(page)).toEqual({ rounds, simulations });

    await remove.click();
    await expect(prompt).toHaveAccessibleDescription(scenario.count);
    const other = await context.newPage();
    await other.goto(scenario.path);
    const lateRound = finishedFixture(3);
    const lateComparison = comparisonFixture(3);
    if (scenario.route === "rounds") {
      await historyRecords(other, { removeRound: rounds[0].roundNumber });
      await writeRoundFixtures(other, { rounds: [lateRound] });
    } else {
      await historyRecords(other, { removeComparison: simulations[0].id, simulations: [lateComparison] });
    }
    await prompt.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
    await expect(prompt).toHaveAccessibleDescription(scenario.translated);
    await prompt.getByRole("button", { name: scenario.confirm }).click();
    await expect(prompt).toHaveCount(0);
    expect(await historyRecords(page)).toEqual(scenario.route === "rounds"
      ? { rounds: [lateRound], simulations }
      : { rounds, simulations: [lateComparison] });
    await expect.poll(() => committedLanguage(page)).toBe("es-MX");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "es-MX");
    await expect(page.getByRole("button", { name: scenario.route === "rounds" ? "Ver partida 3" : "Ver comparación" })).toHaveCount(1);
  });
}

test("keeps simulation results after a quota failure and retries without duplicate writes", async ({ page }) => {
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (record: unknown, key?: IDBValidKey) {
      if (this.name === "simulations" && sessionStorage.getItem("simulation-quota") === "once") {
        sessionStorage.removeItem("simulation-quota");
        throw new DOMException("Simulated quota failure", "QuotaExceededError");
      }
      return original.call(this, record, key);
    };
  });
  await page.goto("/simulations");
  await expect(page.getByText("Add 2 more tables to run a simulation.")).toBeVisible();
  const savedRound = finishedFixture(1);
  await writeRoundFixtures(page, { tables: roundTables, rounds: [savedRound] });
  await page.reload();
  await page.getByRole("checkbox", { name: "Table 1" }).check();
  await page.getByRole("checkbox", { name: "Table 2" }).check();
  await page.getByLabel("Rounds to simulate").fill("1");
  await page.getByRole("button", { name: "Run simulation" }).click();
  const results = page.getByText("1 round compared", { exact: true });
  await expect(results).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("simulation-quota", "once"));
  const save = page.getByRole("button", { name: "Save comparison" });
  await save.click();
  await expect(page.getByRole("alert").filter({ hasText: "The results are still here" })).toBeVisible();
  await expect(results).toBeVisible();
  expect(await historyRecords(page)).toEqual({ rounds: [savedRound], simulations: [] });
  await save.click();
  await expect(page.getByRole("status").filter({ hasText: "Comparison saved." })).toBeVisible();
  const stored = await historyRecords(page);
  expect(stored.rounds).toEqual([savedRound]);
  expect(stored.simulations).toHaveLength(1);
  expect(stored.simulations[0].settings.rounds).toBe(1);
});
