import { expect, webkit, type Page } from "@playwright/test";
import { test } from "./empty-collection";
import { committedLanguage } from "./storage-helpers";
import { comparisonFixture, historyRecords } from "./history-fixtures";
import {
  activeFixture,
  finishedFixture,
  readRoundFixtures,
  roundTables,
  writeRoundFixtures,
} from "./round-fixtures";
import { interactiveRound, layouts } from "../fixtures/loteria";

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
      baseURL,
      viewport,
      isMobile,
      hasTouch,
    });
    try {
      await provide(profile.pages()[0]);
    } finally {
      await profile.close();
    }
  },
});

async function expectDeck(page: Page) {
  const library = page.getByRole("list", { name: /Card library|Biblioteca de cartas/ });
  await expect(library.getByRole("button")).toHaveCount(54);
  const images = library.locator("img");
  await expect
    .poll(() =>
      images.evaluateAll((nodes) =>
        nodes.map((node) => {
          const image = node as HTMLImageElement;
          const url = new URL(image.currentSrc || image.src);
          return image.complete && image.naturalWidth > 0 && url.origin === location.origin
            ? url.pathname
            : "";
        }),
      ),
    )
    .toEqual(Array.from({ length: 54 }, (_, index) => `/cards/${String(index + 1).padStart(2, "0")}.webp`));
}

pictureTest(
  "shows the full local deck in fresh and upgraded profiles and preserves saved work",
  async ({ picturePage: page }) => {
    test.setTimeout(65_000);
    await page.goto("/cards");
    await expectDeck(page);
    const gallery = page.getByRole("list", { name: "Card library" });
    for (const [number, name] of [
      [1, "El Gallo"],
      [2, "El Diablito"],
      [40, "El Alacrán"],
      [54, "La Rana"],
    ] as const) {
      await expect(
        gallery.getByRole("button", { name: `Card ${number}, ${name}`, exact: true }),
      ).toContainText(name);
    }
    expect(
      await gallery
        .getByRole("button")
        .evaluateAll(
          (buttons) =>
            buttons.filter((button, index) =>
              button.getAttribute("aria-label")?.startsWith(`Card ${index + 1}, `),
            ).length,
        ),
    ).toBe(54);

    const round = finishedFixture(1);
    const comparison = comparisonFixture(1);
    const active = activeFixture(interactiveRound.regular, 7);
    await writeRoundFixtures(page, { tables: roundTables, rounds: [round], active });
    await historyRecords(page, { simulations: [comparison] });
    await page.evaluate(async () => {
      const database = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("loteria", 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        await new Promise<void>((resolve, reject) => {
          const transaction = database.transaction("cards", "readwrite");
          const cards = transaction.objectStore("cards");
          const legacy = cards.get(7);
          legacy.onsuccess = () =>
            cards.put({
              ...legacy.result,
              name: "Blue Moon",
              picture: new Blob(["old customization"], { type: "image/png" }),
            });
          transaction.oncomplete = () => resolve();
          transaction.onabort = () => reject(transaction.error);
        });
      } finally {
        database.close();
      }
    });
    await page.reload();
    await expectDeck(page);
    const card = page.getByRole("button", { name: "Card 7, Blue Moon" });
    await card.click();
    const editor = page.getByRole("dialog");
    await expect(editor.locator('input[type="file"]')).toHaveCount(0);
    await editor.getByRole("textbox", { name: "Card name" }).fill("Evening Moon");
    await editor.getByRole("button", { name: "Save card" }).click();
    await expect(editor.getByText("Card saved.")).toBeVisible();
    await editor.getByRole("button", { name: "Close" }).click();

    await page.goto("/tables/1");
    const cell = page.getByRole("list", { name: "Table layout" }).getByRole("button").nth(6);
    await expect(cell).toHaveAccessibleName(/Card 7, Evening Moon$/);
    await expect(cell.locator("img")).toHaveAttribute("src", /\/cards\/07\.webp$/);
    await cell.press("Enter");
    const picker = page.getByRole("dialog");
    await page.getByRole("banner").getByRole("combobox").selectOption("es-MX");
    await expect(
      picker.getByRole("button", { name: "Carta 7, Evening Moon" }).locator("img"),
    ).toHaveAttribute("src", /\/cards\/07\.webp$/);
    await expect.poll(() => committedLanguage(page)).toBe("es-MX");

    await page.goto("/rounds/play");
    await expect(page.getByRole("region", { name: "Carta actual" }).locator("img")).toHaveAttribute(
      "src",
      /\/cards\/07\.webp$/,
    );
    await expect(page.locator("[data-marked]").first()).toContainText("marcada");
    await page.goto("/rounds/history");
    await page.getByRole("button", { name: "Ver partida 1" }).click();
    await expect(page.getByRole("dialog").getByText("Gana la tabla 2")).toBeVisible();
    await expect(page.getByRole("dialog").locator('img[src$="/cards/07.webp"]').first()).toBeAttached();
    await page.goto("/simulations/history");
    await page.getByRole("button", { name: "Ver comparación" }).click();
    await page.getByRole("dialog").getByText("Diseños originales de las tablas", { exact: true }).click();
    await expect(page.getByRole("dialog").locator('img[src$="/cards/07.webp"]').first()).toBeAttached();
    expect(await historyRecords(page)).toEqual({ rounds: [round], simulations: [comparison] });
    expect((await readRoundFixtures(page)).active).toEqual(active);
  },
);

test("keeps the card number and name accessible when an illustration fails", async ({ page }) => {
  await page.route("**/cards/07.webp", (route) => route.abort());
  await page.goto("/cards");
  const card = page.getByRole("button", { name: "Card 7, La Escalera", exact: true });
  await expect(card).toBeVisible();
  await expect(card.locator("img")).toHaveCount(0);
  await expect(card).toContainText("La Escalera");
  await card.click();
  await expect(page.getByRole("textbox", { name: "Card name" })).toHaveValue("La Escalera");
});

test("validates, edits and deletes tables and preserves unsaved work on discard cancellation", async ({
  page,
  hasTouch,
}) => {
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
  await expect(
    page.getByRole("list", { name: "Diseño de la tabla" }).getByRole("button").first(),
  ).toHaveAccessibleName(/Carta 1/);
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
  await expect(
    page.getByRole("list", { name: "Table layout" }).getByRole("button").first(),
  ).toHaveAccessibleName(/Card 1, El Gallo$/);
  await fill(page, layouts.A.cells.toReversed());
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page.getByText("Table saved.")).toBeVisible();
  await page.getByRole("link", { name: "Back to tables" }).click();
  await page.getByRole("link", { name: "Add table" }).click();
  await fill(page, layouts.A.cells);
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /matches table 1/i })).toBeVisible();
  await expect(
    page.getByRole("list", { name: "Table layout" }).getByRole("button").last(),
  ).toHaveAccessibleName(/Card 16/);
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
  await expect(
    page.getByRole("list", { name: "Table layout" }).getByRole("button").last(),
  ).toHaveAccessibleName(/Card 16/);
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page).toHaveURL(/\/tables\/1$/);
  await page.reload();
  await expect(
    page.getByRole("list", { name: "Table layout" }).getByRole("button").last(),
  ).toHaveAccessibleName(/Card 16/);

  const other = await context.newPage();
  await other.goto("/tables/1");
  await choose(page, 0, 18);
  await choose(other, 0, 17);
  await other.getByRole("button", { name: "Save table" }).click();
  await expect(other.getByText("Table saved.")).toBeVisible();

  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "changed in another tab" })).toBeVisible();
  await page.getByRole("button", { name: "Load latest version" }).click();
  await expect(
    page.getByRole("list", { name: "Table layout" }).getByRole("button").first(),
  ).toHaveAccessibleName(/Card 18/);
  await page.getByText("Latest saved layout", { exact: true }).click();
  await expect(page.getByRole("list", { name: "Latest saved layout" }).getByText(/Card 17/)).toBeAttached();
  await page.getByRole("button", { name: "Save table" }).click();
  await expect(page.getByText("Table saved.")).toBeVisible();
});
