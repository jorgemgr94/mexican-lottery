import { expect, test, type Page } from "@playwright/test";
import { committedLanguage } from "./storage-helpers";

async function expectLanguage(page: Page, locale: "en-US" | "es-MX") {
  await expect(page.getByRole("banner").getByRole("combobox")).toHaveValue(locale);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

test("keeps open tabs independent and reopens with the last successful save", async ({ context, page: tabA, hasTouch }) => {
  const tabB = await context.newPage();
  await tabB.addInitScript(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      const request = original.call(this, value, key);
      if (this.name === "preferences" && sessionStorage.getItem("abort-next-preference") === "true") {
        sessionStorage.removeItem("abort-next-preference");
        request.addEventListener("success", () => this.transaction.abort(), { once: true });
      }
      return request;
    };
  });
  await tabA.goto("/");
  await tabB.goto("/");
  await expectLanguage(tabA, "en-US");
  await expectLanguage(tabB, "en-US");

  await tabA.bringToFront();
  await tabA.getByRole("combobox", { name: "Language" }).focus();
  await tabA.keyboard.type("esp");
  await expectLanguage(tabA, "es-MX");
  await expect(tabA.getByRole("combobox", { name: "Idioma" })).toBeFocused();
  await expect.poll(() => committedLanguage(tabA)).toBe("es-MX");

  await tabB.bringToFront();
  await tabB.getByRole("link", { name: "Design review" }).click();
  await expect(tabB).toHaveTitle("Design review · Lotería 4×4");
  await expectLanguage(tabB, "en-US");
  await tabB.reload();
  await expectLanguage(tabB, "es-MX");
  await expect(tabB).toHaveTitle("Revisión de diseño · Lotería 4×4");
  const selector = tabB.getByRole("combobox", { name: "Idioma" });
  if (hasTouch) await selector.tap();
  await selector.selectOption("en-US");
  await expectLanguage(tabB, "en-US");
  await expect.poll(() => committedLanguage(tabB)).toBe("en-US");
  await expectLanguage(tabA, "es-MX");

  await tabB.evaluate(() => sessionStorage.setItem("abort-next-preference", "true"));
  await tabB.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expectLanguage(tabB, "es-MX");
  await expect(tabB.getByRole("alert").filter({ hasText: "No se pudo guardar el idioma" })).toBeVisible();

  const fresh = await context.newPage();
  await fresh.goto("/");
  await expectLanguage(fresh, "en-US");
  await tabA.reload();
  await expectLanguage(tabA, "en-US");

  await tabB.getByRole("button", { name: "Reintentar guardar el idioma" }).click();
  await expect.poll(() => committedLanguage(tabB)).toBe("es-MX");
  await tabB.reload();
  await expectLanguage(tabB, "es-MX");
  await fresh.reload();
  await expectLanguage(fresh, "es-MX");
});

test("keeps a draft and dialog focus when switching languages", async ({ page }) => {
  await page.goto("/design-review");
  await expectLanguage(page, "en-US");
  const draft = page.getByRole("textbox", { name: "Display name" });
  await draft.fill("Blue Moon");
  await page.getByRole("button", { name: "Cancel round" }).press("Enter");
  const prompt = page.getByRole("dialog");
  await expect(prompt).toHaveAccessibleDescription(/Round 12.*2 tables/);
  await prompt.getByRole("combobox", { name: "Language" }).focus();
  await page.keyboard.type("esp");
  await expect(prompt.getByRole("combobox", { name: "Idioma" })).toBeFocused();
  await expect(prompt).toHaveAccessibleDescription(/partida 12.*2 tablas/);
  await page.keyboard.press("Escape");
  await expectLanguage(page, "es-MX");
  await expect(page.getByRole("button", { name: "Cancelar partida" })).toBeFocused();
  await expect(page.getByRole("textbox", { name: "Nombre visible" })).toHaveValue("Blue Moon");
  await expect.poll(() => committedLanguage(page)).toBe("es-MX");
});

test("falls back to English for an unsupported stored locale", async ({ page }) => {
  await page.goto("/");
  await expectLanguage(page, "en-US");
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("loteria", 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction("preferences", "readwrite");
      transaction.objectStore("preferences").put({ key: "interface", language: "fr-FR" });
      transaction.oncomplete = () => { database.close(); resolve(); };
      transaction.onabort = () => { database.close(); reject(transaction.error); };
    };
  }));
  await page.reload();
  await expectLanguage(page, "en-US");
  expect(await committedLanguage(page)).toBe("fr-FR");
});

test("serializes rapid language selections in one tab", async ({ page }) => {
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.put;
    const transaction = IDBDatabase.prototype.transaction;
    const overlapping = new WeakSet<IDBTransaction>();
    let writing = false;
    const history: string[] = [];
    window.addEventListener("language-test:inspect", () => {
      document.documentElement.dataset.languageWriteHistory = history.join(",");
    });

    IDBDatabase.prototype.transaction = function (stores, mode, options) {
      const result = transaction.call(this, stores, mode, options);
      if (result.mode === "readwrite" && result.objectStoreNames.contains("preferences")) {
        if (writing) overlapping.add(result);
        writing = true;
        // Register before idb observes the transaction and resumes the write queue.
        result.addEventListener("complete", () => { writing = false; }, { once: true });
        result.addEventListener("abort", () => { writing = false; }, { once: true });
      }
      return result;
    };

    IDBObjectStore.prototype.put = function (value: unknown, key?: IDBValidKey) {
      const request = original.call(this, value, key);
      if (this.name !== "preferences") return request;

      const { language } = value as { language: string };
      history.push(overlapping.has(this.transaction) ? "overlap" : language);
      if (language === "es-MX") {
        request.addEventListener("success", () => this.transaction.abort(), { once: true });
      }
      return request;
    };
  });
  await page.goto("/");
  await expectLanguage(page, "en-US");
  await page.getByRole("combobox", { name: "Language" }).evaluate((element: HTMLSelectElement) => {
    for (const locale of ["es-MX", "en-US"]) {
      element.value = locale;
      element.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });

  await expect.poll(() => committedLanguage(page)).toBe("en-US");
  const history = await page.evaluate(() => {
    window.dispatchEvent(new Event("language-test:inspect"));
    return document.documentElement.dataset.languageWriteHistory;
  });
  expect(history).toBe("es-MX,en-US");
  await expectLanguage(page, "en-US");
  await expect(page.getByText("Couldn’t save the language", { exact: false })).toHaveCount(0);
});
