import { expect, test } from "@playwright/test";
import { committedLanguage } from "./storage-helpers";

test("renders a neutral shell and initializes browser-local data after hydration", async ({
  page,
  request,
}) => {
  const response = await request.get("/");
  expect(response.ok()).toBe(true);
  const html = await response.text();
  expect(html).toContain('<html lang="en-US">');
  expect(html).toContain("Opening local storage");

  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error" && /hydrat/i.test(message.text())) errors.push(message.text());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Rounds" })).toBeVisible();
  await expect(page.getByText("This browser saves your Lotería data", { exact: false })).toHaveCount(0);
  await page.getByRole("link", { name: "Round history", exact: true }).click();
  await expect(page.getByText("This browser saves your Lotería data", { exact: false })).toHaveCount(1);
  await page.getByRole("link", { name: "Back to rounds", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Rounds", exact: true })).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open("loteria", 1);
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            const database = request.result;
            const transaction = database.transaction(
              ["cards", "tables", "counters", "preferences"],
              "readonly",
            );
            const cards = transaction.objectStore("cards").count();
            const tables = transaction.objectStore("tables").count();
            const counter = transaction.objectStore("counters").get("round");
            const preferences = transaction.objectStore("preferences").count();
            transaction.onabort = () => {
              database.close();
              reject(transaction.error);
            };
            transaction.oncomplete = () => {
              database.close();
              resolve({
                cards: cards.result,
                tables: tables.result,
                next: counter.result.nextNumber,
                preferences: preferences.result,
              });
            };
          };
        }),
    ),
  ).toEqual({ cards: 54, tables: 26, next: 1, preferences: 0 });

  await page.reload();
  await expect(page.getByRole("heading", { name: "Rounds" })).toBeVisible();
  await expect(page.getByText("This browser saves your Lotería data", { exact: false })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("allows a local choice while IndexedDB is unavailable and reconnects on retry", async ({ page }) => {
  await page.addInitScript(() => {
    const original = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (name: string, version?: number) {
      if (name === "loteria" && !sessionStorage.getItem("simulated-open-failure")) {
        sessionStorage.setItem("simulated-open-failure", "true");
        throw new DOMException("Local storage unavailable for this attempt", "SecurityError");
      }
      return original.call(this, name, version);
    };
  });
  await page.goto("/");
  await expect(page.getByRole("alert").filter({ hasText: "Local storage is unavailable" })).toBeVisible();
  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(page.locator("html")).toHaveAttribute("lang", "es-MX");
  await expect(page.getByRole("alert").filter({ hasText: "No se pudo guardar el idioma" })).toBeVisible();
  await page.getByRole("button", { name: "Reintentar el almacenamiento local" }).click();
  await expect(page.getByText("Este navegador guarda tus datos de Lotería", { exact: false })).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Idioma" })).toHaveValue("es-MX");
  await page.getByRole("button", { name: "Reintentar guardar el idioma" }).click();
  await expect.poll(() => committedLanguage(page)).toBe("es-MX");
  await page.reload();
  await expect(page.getByRole("combobox", { name: "Idioma" })).toHaveValue("es-MX");
});

test("closes a stale connection and shows reload guidance after a version change", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("combobox", { name: "Language" })).toBeVisible();

  const count = await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const upgrade = indexedDB.open("loteria", 2);
        upgrade.onerror = () => reject(upgrade.error);
        upgrade.onblocked = () => reject(new Error("The previous connection remained open"));
        upgrade.onsuccess = () => {
          const database = upgrade.result;
          const transaction = database.transaction("cards");
          const cards = transaction.objectStore("cards").count();
          transaction.oncomplete = () => {
            database.close();
            resolve(cards.result);
          };
          transaction.onabort = () => {
            database.close();
            reject(transaction.error);
          };
        };
      }),
  );
  expect(count).toBe(54);
  await expect(page.getByRole("alert").filter({ hasText: "Local storage has changed" })).toHaveText(
    "Local storage has changed. Reload this tab to reconnect.",
  );
  await expect(page.getByRole("button", { name: "Reload this tab" })).toBeVisible();
});
