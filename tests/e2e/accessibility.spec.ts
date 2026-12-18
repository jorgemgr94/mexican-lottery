import { expect, type Page } from "@playwright/test";
import { test } from "./empty-collection";
import { interactiveRound } from "../fixtures/loteria";
import { comparisonFixture, historyRecords } from "./history-fixtures";
import { activeFixture, finishedFixture, roundTables, writeRoundFixtures } from "./round-fixtures";
import { committedLanguage } from "./storage-helpers";

type Labels = readonly [string, string];

const screens: readonly {
  path: string;
  heading: Labels;
  target: Labels;
  role: "button" | "link" | "region" | "list";
}[] = [
  {
    path: "/rounds",
    heading: ["Rounds", "Partidas"],
    target: ["Resume round", "Continuar partida"],
    role: "link",
  },
  {
    path: "/rounds/play",
    heading: ["Round 1", "Partida 1"],
    target: ["Current card", "Carta actual"],
    role: "region",
  },
  {
    path: "/rounds/history",
    heading: ["Round history", "Historial de partidas"],
    target: ["View round 1", "Ver partida 1"],
    role: "button",
  },
  {
    path: "/tables",
    heading: ["Tables", "Tablas"],
    target: ["Start from photo", "Empezar con una foto"],
    role: "link",
  },
  {
    path: "/tables/new",
    heading: ["New table", "Nueva tabla"],
    target: ["Table layout", "Diseño de la tabla"],
    role: "list",
  },
  {
    path: "/tables/new/photo",
    heading: ["New table", "Nueva tabla"],
    target: ["Photo prefill", "Llenar con una foto"],
    role: "region",
  },
  {
    path: "/tables/1",
    heading: ["Edit table 1", "Editar tabla 1"],
    target: ["Delete table", "Eliminar tabla"],
    role: "button",
  },
  {
    path: "/cards",
    heading: ["Card library", "Biblioteca de cartas"],
    target: ["Card 7, La Escalera", "Carta 7, La Escalera"],
    role: "button",
  },
  {
    path: "/simulations",
    heading: ["Simulations", "Simulaciones"],
    target: ["Eligible tables", "Tablas elegibles"],
    role: "region",
  },
  {
    path: "/simulations/history",
    heading: ["Simulation history", "Historial de simulaciones"],
    target: ["View comparison", "Ver comparación"],
    role: "button",
  },
];

async function switchLanguage(page: Page, locale: "en-US" | "es-MX") {
  await page.getByRole("banner").getByRole("combobox").selectOption(locale);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect.poll(() => committedLanguage(page)).toBe(locale);
}

async function expectReflow(page: Page) {
  const { content, viewport } = await page.evaluate(() => ({
    content: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
  }));
  expect(content).toBe(viewport);
  const undersized = await page
    .locator("button:visible, select:visible, input:not([type=hidden]):visible, a:visible, summary:visible")
    .evaluateAll((elements) =>
      elements
        .filter((element) => !element.classList.contains("skip-link"))
        .flatMap((element) => {
          const target =
            element instanceof HTMLInputElement && element.type === "radio"
              ? (element.labels?.[0] ?? element)
              : element;
          const { width, height } = target.getBoundingClientRect();
          return width < 44 || height < 44
            ? [{ label: element.getAttribute("aria-label") ?? element.textContent, width, height }]
            : [];
        }),
    );
  expect(undersized).toEqual([]);
}

test("serves all production screens with localized landmarks, controls and responsive layout", async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  await page.goto("/tables");
  await expect(page.getByText("No saved tables yet.")).toBeVisible();
  await writeRoundFixtures(page, {
    tables: roundTables,
    rounds: [finishedFixture(1)],
    active: activeFixture(interactiveRound.regular, 7),
  });
  await historyRecords(page, { simulations: [comparisonFixture(1)] });

  for (const [index, locale] of (["en-US", "es-MX"] as const).entries()) {
    await switchLanguage(page, locale);
    for (const screen of screens) {
      await test.step(`${locale} ${screen.path}`, async () => {
        await page.goto(screen.path);
        const main = page.getByRole("main");
        await expect(main.getByRole("heading", { level: 1 })).toHaveText(screen.heading[index]);
        await expect(main.getByRole(screen.role, { name: screen.target[index], exact: true })).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("lang", locale);
        await expect(page).toHaveTitle(/ · Lotería$/);
        const nav = page.getByRole("navigation", {
          name: index === 0 ? "Main navigation" : "Navegación principal",
        });
        await expect(nav.getByRole("link")).toHaveCount(4);
        await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
        await expectReflow(page);
        if (screen.path === "/rounds/play" || screen.path === "/simulations/history") {
          await page.screenshot({
            path: testInfo.outputPath(`${locale}-${screen.path.split("/").at(-1)}.jpg`),
            type: "jpeg",
            quality: 75,
          });
        }
      });
    }
  }

  const retired = await page.goto("/design-review");
  expect(retired?.status()).toBe(404);
});

test("supports keyboard focus, marked cards and live announcements in English and Spanish", async ({
  page,
  hasTouch,
}, testInfo) => {
  await page.goto("/rounds");
  await expect(page.getByRole("heading", { name: "Rounds" })).toBeVisible();
  await expect(page.getByText("Add 2 more tables to start a round.")).toBeVisible();
  await writeRoundFixtures(page, { tables: roundTables, active: activeFixture(interactiveRound.regular, 1) });
  await page.goto("/rounds/play");

  const skip = page.getByRole("link", { name: "Skip to content" });
  await skip.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  const draw = page.getByRole("button", { name: "Draw card", exact: true });
  const started = Date.now();
  await draw.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Card 2 drawn. 2 drawn in total." })).toHaveCount(
    1,
  );
  await testInfo.attach("draw-latency", {
    body: JSON.stringify({ elapsedMs: Date.now() - started }),
    contentType: "application/json",
  });
  await expect(draw).toBeFocused();

  await switchLanguage(page, "es-MX");
  await expect(page.getByText("2 han salido", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("2 han salido", { exact: true })).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  const drawSpanish = page.getByRole("button", { name: "Sacar carta", exact: true });
  await expect(drawSpanish).toHaveCSS("transition-duration", /^0s(?:, 0s)*$/);
  if (hasTouch) await drawSpanish.tap();
  else await drawSpanish.press("Enter");
  await expect(
    page.getByRole("status").filter({ hasText: "Salió la carta 3. Han salido 3 en total." }),
  ).toHaveCount(1);
  await expect(page.locator("[data-marked]").first()).toContainText("marcada");
  const cancel = page.getByRole("button", { name: "Cancelar partida" });
  await cancel.press("Enter");
  const prompt = page.getByRole("dialog");
  await expect(prompt).toHaveAccessibleDescription(/partida 1.*2 tablas/);
  await expect(prompt.getByRole("button", { name: "Seguir jugando" })).toBeFocused();
  await page.getByRole("banner").getByRole("combobox").selectOption("en-US");
  await expect(prompt).toHaveAccessibleDescription(/Round 1.*2 tables/);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Cancel round" })).toBeFocused();

  await page.goto("/tables/new");
  const cell = page.getByRole("list", { name: "Table layout" }).getByRole("button").first();
  await cell.press("Enter");
  const picker = page.getByRole("dialog", { name: "Choose a card" });
  await expect(picker.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("banner").getByRole("combobox")).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(picker.getByRole("button", { name: "Card 54, La Rana", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("banner").getByRole("combobox")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(picker.getByRole("button", { name: "Close" })).toBeFocused();
  await page.getByRole("banner").getByRole("combobox").selectOption("es-MX");
  await expect(page.getByRole("dialog")).toHaveAccessibleName("Elige una carta");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Carta 1, El Gallo", exact: true })
    .press("Enter");
  const first = page.getByRole("list", { name: "Diseño de la tabla" }).getByRole("button").first();
  await expect(first).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "1 de 16 casillas llenas" })).toBeVisible();
  await page.getByRole("button", { name: "Guardar tabla" }).press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "Completa las 16 casillas" })).toBeVisible();
  for (const width of [683, 320]) {
    await page.setViewportSize({ width, height: 720 });
    await expectReflow(page);
  }
});
