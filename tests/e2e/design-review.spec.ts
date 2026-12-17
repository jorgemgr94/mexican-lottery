import { expect, test, type Page } from "@playwright/test";

async function switchLanguage(page: Page, language: "en-US" | "es-MX") {
  await page.getByRole("banner").getByRole("combobox").selectOption(language);
  await expect(page.locator("html")).toHaveAttribute("lang", language);
}

async function expectTargets(page: Page) {
  const small = await page.locator("button:visible, select:visible, input:visible, a:visible, summary:visible")
    .evaluateAll((elements) => elements
      .filter((element) => !element.classList.contains("skip-link"))
      .map((element) => {
        const { width, height } = element.getBoundingClientRect();
        return { name: element.getAttribute("aria-label") ?? element.textContent, width, height };
      })
      .filter(({ width, height }) => width < 44 || height < 44));
  expect(small).toEqual([]);
}

test.beforeEach(async ({ page }) => {
  await page.goto("/design-review");
  await expect(page.getByRole("heading", { name: "Round 12" })).toBeVisible();
});

test("shows the reference round and all translated fixture states", async ({ page }) => {
  await expect(page).toHaveTitle("Design review · Lotería 4×4");
  await page.getByLabel("Language").focus();
  await page.keyboard.type("esp");
  await expect(page.locator("html")).toHaveAttribute("lang", "es-MX");
  await expect(page.getByLabel("Idioma")).toBeFocused();
  await expect(page).toHaveTitle("Revisión de diseño · Lotería 4×4");
  await page.getByRole("link", { name: "Lotería 4×4" }).click();
  await expect(page).toHaveTitle("Partidas · Lotería 4×4");
  await expect(page.getByLabel("Idioma")).toHaveValue("es-MX");
  await page.getByRole("link", { name: "Revisión de diseño" }).click();
  await expect(page).toHaveTitle("Revisión de diseño · Lotería 4×4");
  await switchLanguage(page, "en-US");
  await expect(page).toHaveTitle("Design review · Lotería 4×4");
  await expect(page.getByText("7 of 16 marked")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save table" }).first()).toBeDisabled();
  await expect(page.getByRole("alert").filter({ hasText: "matches Table 3" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "500 rounds compared" })).toBeVisible();
  await expectTargets(page);

  await switchLanguage(page, "es-MX");
  await expect(page).toHaveTitle("Revisión de diseño · Lotería 4×4");
  await expect(page.getByRole("heading", { name: "Partida 12" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "El idioma cambió a español." })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Revisión de foto", exact: true })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "coincide con la tabla 3" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Guardando tabla…" })).toBeDisabled();
  await expect(page.getByText("Cargando tablas…")).toBeVisible();
  await expect(page.getByText("Sin participaciones")).toHaveCount(2);
  await expectTargets(page);

  const draw = page.getByRole("button", { name: "Sacar carta" });
  await draw.focus();
  await draw.press("Enter");
  await expect(page.getByRole("button", { name: "Sacando carta…" })).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "Salió la carta 16." })).toBeAttached();
  await page.getByRole("button", { name: "Volver a intentar" }).click();
  await expect(page.getByText("Se cargaron las tablas.")).toBeVisible();
});

test("contains keyboard focus, keeps a draft and returns focus after a touch or keyboard choice", async ({ page, hasTouch }) => {
  const cell = page.getByRole("button", { name: "Row 1, column 1: Add card" });
  if (hasTouch) await cell.tap();
  else await cell.press("Enter");

  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveAccessibleName("Choose a card");
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Card 24", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  const selector = dialog.getByLabel("Language");
  await selector.focus();
  await page.keyboard.type("esp");
  await expect(dialog).toHaveAccessibleName("Elige una carta");
  await expect(dialog.getByLabel("Idioma")).toBeFocused();
  const choice = dialog.getByRole("button", { name: "Carta 7", exact: true });
  if (hasTouch) await choice.tap();
  else await choice.press("Enter");

  await expect(dialog).toHaveCount(0);
  const edited = page.getByRole("list", { name: "Nueva tabla" })
    .getByRole("button", { name: "Fila 1, columna 1: Carta 7", exact: true });
  await expect(edited).toBeFocused();
  const cancel = page.getByRole("button", { name: "Cancelar partida" });
  await cancel.press("Enter");
  const prompt = page.getByRole("dialog");
  await expect(prompt).toHaveAccessibleName("Cancelar partida");
  await expect(prompt.getByRole("button", { name: "Seguir jugando" })).toBeFocused();
  await expect(prompt).toHaveAccessibleDescription(/partida 12.*2 tablas/);
  await prompt.getByLabel("Idioma").selectOption("en-US");
  await expect(prompt).toHaveAccessibleDescription(/Round 12.*2 tables/);
  await page.keyboard.press("Escape");
  await expect(prompt).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Cancel round" })).toBeFocused();
  await expect(page.getByRole("list", { name: "New table" })
    .getByRole("button", { name: "Row 1, column 1: Card 7", exact: true })).toBeVisible();

  const history = page.getByRole("button", { name: /View all 14 draws/ });
  await history.press("Enter");
  await expect(page.getByRole("dialog").getByRole("listitem")).toHaveCount(14);
  await page.keyboard.press("Escape");
  await expect(history).toBeFocused();
});

test("reflows Spanish at narrow and 200% zoom-equivalent widths with reduced motion", async ({ page }) => {
  await switchLanguage(page, "es-MX");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [[683, 384], [320, 720]]) {
    await page.setViewportSize({ width, height });
    const bodyWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(bodyWidth).toBe(width);
    await expectTargets(page);
  }

  const marked = page.locator("[data-marked]").first();
  await expect(marked.getByText("✓")).toBeVisible();
  const draw = page.getByRole("button", { name: "Sacar carta" });
  await expect(draw).toHaveCSS("transition-duration", "0s");
  const results = page.getByRole("region", { name: "Resultados por tabla" });
  expect(await results.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
  await results.focus();
  await expect(results).toBeFocused();
  await results.evaluate((node) => { node.scrollLeft = node.scrollWidth; });
  expect(await results.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
});
