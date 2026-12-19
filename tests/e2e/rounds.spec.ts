import { expect } from "@playwright/test";
import { test } from "./empty-collection";
import { comparison, interactiveRound, reloadRound } from "../fixtures/loteria";
import { activeFixture, readRoundFixtures, roundTables, writeRoundFixtures } from "./round-fixtures";

test("requires two participants and offers resume after a normal start", async ({ page, context }) => {
  await page.goto("/rounds");
  await expect(page.getByText("Add 2 more tables to start a round.")).toBeVisible();
  await writeRoundFixtures(page, { tables: roundTables.slice(0, 1) });
  await page.reload();
  await expect(page.getByText("Add 1 more table to start a round.")).toBeVisible();
  await writeRoundFixtures(page, { tables: roundTables });
  await page.reload();
  await expect(page.getByRole("button", { name: "Start round" })).toBeDisabled();
  await page.getByRole("checkbox", { name: "Table 1" }).check();
  await expect(page.getByRole("button", { name: "Start round" })).toBeDisabled();
  await page.getByRole("checkbox", { name: "Table 2" }).check();
  await page.getByRole("button", { name: "Start round" }).click();
  await expect(page).toHaveURL(/\/rounds\/play$/);
  await expect(page.getByText("Ready to draw")).toBeVisible();
  await page.goto("/rounds");
  await page.getByRole("link", { name: "Resume round" }).click();
  await expect(page).toHaveURL(/\/rounds\/play$/);
  await expect(page.getByText("54 remaining")).toBeVisible();

  const other = await context.newPage();
  await other.goto("/rounds/play");
  await expect(other.getByText("Ready to draw")).toBeVisible();
  await page.getByRole("button", { name: "Draw card" }).click();
  await expect(page.getByText("1 drawn", { exact: true })).toBeVisible();
  await other.getByRole("button", { name: "Draw card" }).click();
  await expect(other.getByRole("alert").filter({ hasText: "changed in another tab" })).toBeVisible();
  await other.getByRole("button", { name: "Refresh round" }).click();
  await expect(other.getByText("1 drawn", { exact: true })).toBeVisible();
  expect((await readRoundFixtures(page)).active?.drawn).toHaveLength(1);
});

test("caps the selection at 54 even when more tables are saved", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/rounds");
  await expect(page.getByText("Add 2 more tables to start a round.")).toBeVisible();
  const tables = Array.from({ length: 55 }, (_, index) => {
    const group = Math.floor(index / 39);
    const cells = [...interactiveRound.tables[0].cells.slice(0, 14), 15 + group, 16 + (index % 39) + group];
    return { ...roundTables[0], id: index + 1, cells, setKey: cells.join(",") };
  });
  await writeRoundFixtures(page, { tables });
  await page.reload();
  const checkboxes = page.getByRole("checkbox");
  await expect(checkboxes).toHaveCount(55);
  for (let index = 0; index < 54; index += 1) await checkboxes.nth(index).press("Space");
  await expect(page.getByText("54 tables selected")).toBeVisible();
  await expect(checkboxes.nth(54)).toBeDisabled();
  await checkboxes.first().uncheck();
  await expect(checkboxes.last()).toBeEnabled();
  await checkboxes.last().check();
  await expect(page.getByText("54 tables selected")).toBeVisible();
});

test("double activations and key repeat preserve one draw, reload order and round cancellation", async ({
  page,
  hasTouch,
}) => {
  test.setTimeout(120_000);
  await page.goto("/rounds");
  await expect(page.getByText("Add 2 more tables to start a round.")).toBeVisible();
  await writeRoundFixtures(page, { tables: roundTables, active: activeFixture(reloadRound.regular) });
  await page.goto("/rounds/play");
  await expect(page.getByText("Ready to draw")).toBeVisible();

  for (let index = 0; index < 20; index += 1) {
    const spanish = index >= 8;
    if (index === 8) {
      const before = await readRoundFixtures(page);
      await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
      await expect(page.locator("html")).toHaveAttribute("lang", "es-MX");
      expect((await readRoundFixtures(page)).active).toEqual(before.active);
    }
    const draw = page.getByRole("button", {
      name: spanish ? /^(Sacar carta|Sacando carta…)$/ : /^(Draw card|Drawing…)$/,
    });
    async function activate() {
      const box = await draw.boundingBox();
      if (!box) throw new Error("Draw button not visible");
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      if (hasTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    }
    await draw.scrollIntoViewIfNeeded();
    await activate();
    await page.waitForTimeout(100);
    await activate();
    await expect(
      page.getByText(spanish ? `${index + 1} han salido` : `${index + 1} drawn`, { exact: true }),
    ).toBeVisible({ timeout: 12_000 });
    if ((index + 1) % 4 === 0) {
      const deck = (await readRoundFixtures(page)).active!;
      await page.reload();
      await expect(page.getByRole("button", { name: spanish ? "Sacar carta" : "Draw card" })).toBeVisible();
      expect((await readRoundFixtures(page)).active).toEqual(deck);
    }
    await page.waitForTimeout(500);
  }
  const active = (await readRoundFixtures(page)).active!;
  expect(active.drawn).toEqual(reloadRound.regular.slice(0, 20));
  expect(active.remaining).toHaveLength(reloadRound.expected.remaining);
  expect(active.remaining[0]).toBe(reloadRound.expected.next);
  await expect(page.getByRole("list", { name: "Últimas cartas" }).getByRole("listitem")).toHaveText([
    "37",
    "38",
    "39",
  ]);
  await page.getByRole("button", { name: "Ver las 20 cartas que salieron" }).click();
  const sequence = page.getByRole("dialog", { name: "Cartas en orden de salida" });
  await expect(sequence.getByRole("listitem")).toHaveText(active.drawn.map(String));
  await sequence.getByRole("button", { name: "Cerrar" }).click();
  for (const [name, count] of [
    ["Sacar carta", 21],
    ["Draw card", 22],
  ] as const) {
    if (count === 22) await page.getByRole("combobox", { name: "Idioma" }).selectOption("en-US");
    const draw = page.getByRole("button", { name });
    await draw.focus();
    await page.keyboard.down("Enter");
    await expect.poll(async () => (await readRoundFixtures(page)).active?.drawn.length).toBe(count);
    await page.waitForTimeout(450);
    await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    expect((await readRoundFixtures(page)).active?.drawn).toEqual(reloadRound.regular.slice(0, count));
  }
  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");

  await page.getByRole("button", { name: "Cancelar partida" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Seguir jugando" }).click();
  expect((await readRoundFixtures(page)).active?.drawn).toHaveLength(22);
  await page.getByRole("button", { name: "Cancelar partida" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancelar partida" }).click();
  await expect(page).toHaveURL(/\/rounds$/);
  expect(await readRoundFixtures(page)).toEqual({ active: undefined, rounds: [] });
});

test("retries the final save and shows the deterministic winner and ordered draws", async ({ page }) => {
  await page.goto("/rounds");
  await expect(page.getByText("Add 2 more tables to start a round.")).toBeVisible();
  await writeRoundFixtures(page, { active: activeFixture(interactiveRound.regular, 16) });
  await page.goto("/rounds/play");
  await expect(page.getByText("16 drawn")).toBeVisible();

  // Replay explicit bounded samples through the same Fisher–Yates used in play.
  const working = Array.from({ length: 54 }, (_, index) => index + 1);
  const indices: number[] = [];
  for (let last = 53; last > 0; last -= 1) {
    const pick = working.indexOf(interactiveRound.tiebreak[last]);
    indices.push(pick);
    [working[last], working[pick]] = [working[pick], working[last]];
  }
  await page.evaluate((samples) => {
    const random = crypto.getRandomValues.bind(crypto);
    Object.defineProperty(crypto, "getRandomValues", {
      value(target: ArrayBufferView) {
        if (target instanceof Uint32Array && target.length === 1 && samples.length) {
          target[0] = samples.shift()!;
          return target;
        }
        return random(target);
      },
    });
    const original = IDBObjectStore.prototype.delete;
    let fail = true;
    IDBObjectStore.prototype.delete = function (key) {
      if (this.name === "active" && fail) {
        fail = false;
        throw new DOMException("Final write test", "QuotaExceededError");
      }
      return original.call(this, key);
    };
  }, indices);
  await page.getByRole("button", { name: "Draw card" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /draw could not be saved/i })).toBeVisible();
  expect((await readRoundFixtures(page)).rounds).toEqual([]);
  expect((await readRoundFixtures(page)).active?.drawn).toHaveLength(16);
  const confetti = page.locator("canvas");
  await expect(confetti).toHaveCount(0);
  await page.getByRole("button", { name: "Retry draw" }).click();
  await expect(page.getByText("17 drawn", { exact: true })).toBeVisible();
  // Sample immediately after the draw renders so a delayed celebration fails this check.
  expect(await confetti.isVisible()).toBe(true);
  await expect(confetti).toHaveAttribute("data-celebration", "burst");
  const viewport = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight }));
  await expect(confetti).toHaveAttribute("width", String(viewport.width));
  await expect(confetti).toHaveAttribute("height", String(viewport.height));
  expect(await page.getByText("Table 2 wins the tiebreak").isVisible()).toBe(true);
  const finalNumber = String(interactiveRound.regular[16]).padStart(2, "0");
  await expect(page.getByRole("region", { name: "Current card" }).locator("img")).toHaveAttribute(
    "src",
    new RegExp(`/cards/${finalNumber}[.]webp$`),
  );
  const summary = page.getByRole("dialog", { name: "Round 1 result" });
  await expect(summary).toHaveCount(0);
  const boards = page.getByRole("region", { name: "Tables by marked cards" });
  await expect(page.getByRole("status").filter({ hasText: "Table 2 wins the tiebreak" })).toBeVisible();
  await expect(boards.getByRole("region", { name: "Table 1" })).toContainText("Completed");
  await expect(boards.getByRole("region", { name: "Table 2" })).toContainText("Winner");
  for (const table of await boards.getByRole("region").all()) {
    await expect(table).toHaveCSS("background-image", /linear-gradient/);
  }
  await expect(confetti).toHaveCSS("pointer-events", "none");
  await expect(confetti).toHaveAttribute("data-celebration", "gentle");
  await page.waitForTimeout(5000);
  await expect(confetti).toHaveAttribute("data-celebration", "gentle");
  await expect(summary).toHaveCount(0);
  await page.getByRole("button", { name: "View result" }).click();
  await expect(confetti).toHaveCount(0);
  await expect(summary.getByText("Table 2 wins")).toBeVisible();
  await expect(summary.getByText("Table 1 · 8")).toBeVisible();
  await expect(summary.getByText("Table 2 · 42")).toBeVisible();
  expect((await readRoundFixtures(page)).rounds[0]).toMatchObject({
    drawn: interactiveRound.regular.slice(0, 17),
    finishers: [1, 2],
    winnerId: 2,
    tiebreak: interactiveRound.expected.tiebreak,
  });
  await page.getByRole("banner").getByRole("combobox").selectOption("es-MX");
  await expect(
    page.getByRole("dialog", { name: "Resultado de la partida 1" }).getByText("Gana la tabla 2"),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Ver resultado" })).toBeFocused();
  await expect(page.getByText("Tabla 2 gana el desempate")).toBeVisible();
  await expect(confetti).toHaveCount(0, { timeout: 10000 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("combobox", { name: "Idioma" }).selectOption("en-US");
  await expect(page.getByText("Table 2 wins the tiebreak")).toBeVisible();
  await expect(confetti).toHaveCount(0);
});

test("celebrates a single named winner in Spanish without motion and keeps results optional", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/rounds");
  await expect(page.getByText("Add 2 more tables to start a round.")).toBeVisible();
  const active = activeFixture(comparison.rounds[0].regular, 39);
  active.participants[0].name = "Las Flores";
  await writeRoundFixtures(page, { active });
  await page.goto("/rounds/play");
  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await page.getByRole("button", { name: "Sacar carta" }).click();
  await expect(page.getByText("40 han salido", { exact: true })).toBeVisible();
  expect(await page.getByText("Gana Las Flores").isVisible()).toBe(true);
  await expect(page.getByRole("region", { name: "Las Flores" })).toContainText("Ganadora");
  await expect(page.getByRole("region", { name: "Tabla 2" })).not.toContainText(/Ganadora|Completa/);
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "Ver resultado" }).click();
  await expect(page.getByRole("dialog").getByText("Gana Las Flores")).toBeVisible();
});
