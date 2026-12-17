import { expect, test, webkit, type Page } from "@playwright/test";
import { committedLanguage } from "./storage-helpers";
import { layouts } from "../fixtures/loteria";

async function choose(page: Page, index: number, number: number, touch = false) {
  const cell = page.getByRole("list", { name: "Table layout" }).getByRole("button").nth(index);
  if (touch) await cell.tap();
  else await cell.press("Enter");
  const card = page.getByRole("dialog").getByRole("button", { name: new RegExp(`^Card ${number}(?:,|$)`) });
  if (touch) await card.tap();
  else await card.press("Enter");
  await expect(cell).toBeFocused();
}

async function fill(page: Page, cells: readonly number[], touch = false) {
  for (const [index, number] of cells.entries()) await choose(page, index, number, touch);
}

const pictureTest = test.extend<{ picturePage: Page }>({
  picturePage: async ({ browserName, page, baseURL, viewport, isMobile, hasTouch }, provide, testInfo) => {
    if (browserName !== "webkit") {
      await provide(page);
      return;
    }

    // WebKit's ephemeral test contexts reject IndexedDB Blob writes.
    const profile = await webkit.launchPersistentContext(testInfo.outputPath("webkit-profile"), {
      baseURL, viewport, isMobile, hasTouch,
    });
    try {
      await provide(profile.pages()[0]);
    } finally {
      await profile.close();
    }
  },
});

pictureTest("keeps custom names and pictures while localizing generic gallery and picker cards", async ({ picturePage: page }) => {
  test.setTimeout(65_000);
  await page.goto("/cards");
  const gallery = page.getByRole("list", { name: "Card library" });
  await expect(gallery.getByRole("button")).toHaveCount(54);
  await gallery.getByRole("button", { name: "Card 7", exact: true }).click();
  const editor = page.getByRole("dialog");
  await editor.getByRole("textbox", { name: "Card name" }).fill("Blue Moon");
  await editor.getByLabel("Card picture").setInputFiles({
    name: "moon.png", mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAMCAIAAADkharWAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAGElEQVQokWNQ8FpMEmIY1eA1GkoK2MIAAGAVycG8579KAAAAAElFTkSuQmCC", "base64"),
  });
  await editor.getByRole("button", { name: "Save card" }).click();
  await expect(editor.getByText("Card saved.")).toBeVisible();
  await editor.getByRole("button", { name: "Close" }).click();
  const englishCard = gallery.getByRole("button", { name: "Card 7, Blue Moon" });
  await expect(englishCard.locator("img")).toHaveAttribute("src", /^blob:/);
  await expect(gallery.getByRole("button", { name: "Card 8", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Tables", exact: true }).click();
  await page.getByRole("link", { name: "Add table" }).click();
  await page.getByRole("list", { name: "Table layout" }).getByRole("button").first().press("Enter");
  const picker = page.getByRole("dialog");
  await expect(picker.getByRole("button", { name: "Card 7, Blue Moon" })).toBeVisible();
  await expect(picker.getByRole("button", { name: "Card 8", exact: true })).toBeVisible();
  await picker.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(picker.getByRole("button", { name: "Carta 7, Blue Moon" })).toBeVisible();
  await expect(picker.getByRole("button", { name: "Carta 8", exact: true })).toBeVisible();
  // Wait for the preference transaction before reloading.
  await expect.poll(() => committedLanguage(page)).toBe("es-MX");
  await picker.getByRole("button", { name: "Cerrar" }).click();
  await page.getByRole("link", { name: "Cartas", exact: true }).click();
  await expect(page).toHaveURL(/\/cards$/);
  await page.reload();
  const spanishGallery = page.getByRole("list", { name: "Biblioteca de cartas" });
  await expect(spanishGallery.getByRole("button", { name: "Carta 7, Blue Moon" }).locator("img")).toHaveAttribute("src", /^blob:/);
  await expect(spanishGallery.getByRole("button", { name: "Carta 8", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Tablas", exact: true }).click();
  await page.getByRole("link", { name: "Agregar tabla" }).click();
  await page.getByRole("list", { name: "Diseño de la tabla" }).getByRole("button").first().press("Enter");
  await expect(picker.getByRole("button", { name: "Carta 7, Blue Moon" })).toBeVisible();
  await expect(picker.getByRole("button", { name: "Carta 8", exact: true })).toBeVisible();
  await picker.getByRole("combobox", { name: "Idioma" }).selectOption("en-US");
  await expect(picker.getByRole("button", { name: "Card 7, Blue Moon" })).toBeVisible();
  await expect(picker.getByRole("button", { name: "Card 8", exact: true })).toBeVisible();
  await picker.getByRole("button", { name: "Close" }).click();
  await page.getByRole("link", { name: "Cards", exact: true }).click();
  await expect(gallery.getByRole("button", { name: "Card 7, Blue Moon" })).toBeVisible();
  await expect(gallery.getByRole("button", { name: "Card 8", exact: true })).toBeVisible();
  await englishCard.click();
  await editor.getByLabel("Card picture").setInputFiles({
    name: "replacement.png", mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAMCAIAAADkharWAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAGElEQVQokWPgSA0lCTGMakgdDSUObGEAAOtGkYExMvn+AAAAAElFTkSuQmCC", "base64"),
  });
  await editor.getByRole("button", { name: "Save card" }).click();
  await expect(editor.getByText("Card saved.")).toBeVisible();
  await editor.getByRole("button", { name: "Close" }).click();
  await page.reload();
  await expect(englishCard.locator("img")).toHaveAttribute("src", /^blob:/);
});

test("validates, edits and deletes tables and preserves unsaved work on discard cancellation", async ({ page, hasTouch }) => {
  test.setTimeout(100_000);
  await page.goto("/tables");
  await expect(page.getByText("No saved tables yet.")).toBeVisible();
  await page.getByRole("link", { name: "Add table" }).click();
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Fill all 16 cells" })).toBeVisible();
  await choose(page, 0, 1, hasTouch);
  await choose(page, 1, 1);
  const repeated = page.getByRole("button", { description: "This number also appears in another cell." });
  await expect(repeated).toHaveCount(2);
  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(page.getByRole("list", { name: "Diseño de la tabla" }).getByRole("button").first()).toHaveAccessibleName(/Carta 1/);
  await page.getByRole("combobox", { name: "Idioma" }).selectOption("en-US");
  await page.getByRole("link", { name: "Back to tables" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Keep editing" }).click();
  await expect(repeated).toHaveCount(2);
  await page.getByRole("link", { name: "Back to tables" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Discard changes" }).click();
  await expect(page).toHaveURL(/\/tables$/);
  await page.getByRole("link", { name: "Add table" }).click();
  await expect(page.getByText("0 of 16 cells filled")).toBeVisible();
  await fill(page, layouts.A.cells);
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page).toHaveURL(/\/tables\/1$/);
  await page.reload();
  await expect(page.getByRole("list", { name: "Table layout" }).getByRole("button").first()).toHaveAccessibleName(/Card 1$/);
  await fill(page, layouts.A.cells.toReversed());
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page.getByText("Table saved.")).toBeVisible();
  await page.getByRole("link", { name: "Back to tables" }).click();
  await page.getByRole("link", { name: "Add table" }).click();
  await fill(page, layouts.A.cells);
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /matches table 1/i })).toBeVisible();
  await expect(page.getByRole("list", { name: "Table layout" }).getByRole("button").last()).toHaveAccessibleName(/Card 16/);
  await fill(page, layouts.B.cells);
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page).toHaveURL(/\/tables\/2$/);
  await page.getByRole("button", { name: "Delete table" }).click();
  let prompt = page.getByRole("dialog");
  await expect(prompt).toHaveAccessibleDescription(/Table 2/i);
  await prompt.getByRole("button", { name: "Keep table" }).click();
  await expect(page).toHaveURL(/\/tables\/2$/);
  await page.getByRole("button", { name: "Delete table" }).click();
  await prompt.getByRole("button", { name: "Delete table" }).click();
  await expect(page).toHaveURL(/\/tables$/);
  await page.goto("/tables/2");
  await expect(page.getByText("This table is no longer available.")).toBeVisible();
  await page.getByRole("link", { name: "Back to tables" }).click();
  await page.getByRole("link", { name: "Add table" }).click();
  await fill(page, layouts.C.cells);
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page).toHaveURL(/\/tables\/3$/);
  await page.getByRole("button", { name: "Delete table" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete table" }).click();
  await page.getByRole("link", { name: "Edit table 1" }).click();
  await page.getByRole("button", { name: "Delete table" }).click();
  prompt = page.getByRole("dialog");
  await prompt.getByRole("button", { name: "Delete table" }).click();
  await expect(page.getByText("No saved tables yet.")).toBeVisible();
});

test("recovers the table draft after failed and stale saves", async ({ page, context }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => {
    const add = IDBObjectStore.prototype.add;
    let fail = true;
    IDBObjectStore.prototype.add = function (value, key) {
      if (this.name === "tables" && fail) {
        fail = false;
        throw new DOMException("Quota fault for collection test", "QuotaExceededError");
      }
      return add.call(this, value, key);
    };
  });
  await page.goto("/tables/new");
  await fill(page, layouts.A.cells);
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "out of storage" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Table layout" }).getByRole("button").last()).toHaveAccessibleName(/Card 16/);
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page).toHaveURL(/\/tables\/1$/);
  await page.reload();
  await expect(page.getByRole("list", { name: "Table layout" }).getByRole("button").last()).toHaveAccessibleName(/Card 16/);

  const other = await context.newPage();
  await other.goto("/tables/1");
  await choose(page, 0, 18);
  await choose(other, 0, 17);
  await other.getByRole("button", { name: "Save table" }).click();
  await expect(other.getByText("Table saved.")).toBeVisible();

  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "changed in another tab" })).toBeVisible();
  await page.getByRole("button", { name: "Load latest version" }).click();
  await expect(page.getByRole("list", { name: "Table layout" }).getByRole("button").first()).toHaveAccessibleName(/Card 18/);
  await page.getByText("Latest saved layout", { exact: true }).click();
  await expect(page.getByRole("list", { name: "Latest saved layout" }).getByText(/Card 17/)).toBeAttached();
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page.getByText("Table saved.")).toBeVisible();
});
