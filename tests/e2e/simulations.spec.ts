import { expect, type Page } from "@playwright/test";
import { test } from "./empty-collection";
import { committedLanguage } from "./storage-helpers";
import { finishedFixture, roundTables, writeRoundFixtures } from "./round-fixtures";
import { layouts } from "../fixtures/loteria";
import type { SimulationRecord } from "../../src/storage/schema";

const tables = [
  ...roundTables,
  { ...roundTables[0], id: 3, cells: [...layouts.C.cells], setKey: layouts.C.cells.toSorted((a, b) => a - b).join(",") },
];

async function readSimulations(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("loteria", 1);
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      return await new Promise<{ simulations: SimulationRecord[]; rounds: unknown[] }>((resolve, reject) => {
        const transaction = db.transaction(["simulations", "rounds"]);
        const simulations = transaction.objectStore("simulations").getAll();
        const rounds = transaction.objectStore("rounds").getAll();
        transaction.oncomplete = () => resolve({ simulations: simulations.result, rounds: rounds.result });
        transaction.onabort = () => reject(transaction.error);
      });
    } finally { db.close(); }
  });
}

function checkTotals(result: SimulationRecord, rounds: number, appearances: number) {
  expect(Object.values(result.completionCounts).reduce((sum, count) => sum + count, 0)).toBe(rounds);
  expect(result.tableTotals.reduce((sum, entry) => sum + entry.wins, 0)).toBe(rounds);
  expect(result.tableTotals.reduce((sum, entry) => sum + entry.appearances, 0)).toBe(appearances);
  expect(result).not.toHaveProperty("drawn");
}

test("runs both modes at maximum size and reopens the original snapshots without touching round history", async ({ page, context }) => {
  test.setTimeout(120_000);
  await page.goto("/simulations");
  const run = page.getByRole("button", { name: "Run simulation" });
  await expect(page.getByText("Add 2 more tables to run a simulation.")).toBeVisible();
  await expect(run).toBeDisabled();
  await writeRoundFixtures(page, { tables: tables.slice(0, 1), rounds: [finishedFixture(1)] });
  await page.reload();
  await expect(page.getByText("Add 1 more table to run a simulation.")).toBeVisible();
  await writeRoundFixtures(page, { tables });
  await page.reload();

  for (const id of [1, 2, 3]) await page.getByRole("checkbox", { name: `Table ${id}` }).check();
  const input = page.getByLabel("Rounds to simulate");
  for (const invalid of ["0", "1.5", "100001"]) {
    await input.fill(invalid);
    await run.click();
    await expect(page.getByText("Enter a whole number from 1 to 100,000.")).toBeVisible();
  }
  await input.fill("100000");
  await run.click();
  await expect(page.getByRole("heading", { name: "Comparison results" })).toBeVisible({ timeout: 90_000 });
  expect((await readSimulations(page)).simulations).toEqual([]);
  await page.getByRole("button", { name: "Save comparison" }).click();
  await expect(page.getByText("Comparison saved.")).toBeVisible();
  const fixed = (await readSimulations(page)).simulations[0];
  checkTotals(fixed, 100_000, 300_000);

  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect.poll(() => committedLanguage(page)).toBe("es-MX");
  await page.getByRole("button", { name: "Configurar otra simulación" }).click();
  await page.getByLabel("Muestreo aleatorio").check();
  await page.getByLabel("Tablas por partida").fill("2");
  await page.getByRole("button", { name: "Ejecutar simulación" }).click();
  await expect(page.getByRole("heading", { name: "Resultados de la comparación" })).toBeVisible({ timeout: 90_000 });
  await page.getByRole("button", { name: "Guardar comparación" }).click();
  await expect(page.getByText("Se guardó la comparación.")).toBeVisible();
  const saved = await readSimulations(page);
  const random = saved.simulations.find((record) => record.settings.mode === "random")!;
  checkTotals(random, 100_000, 200_000);
  expect(saved.rounds).toEqual([finishedFixture(1)]);

  const original = tables[0];
  await writeRoundFixtures(page, {
    tables: [{ ...original, cells: original.cells.toReversed(), revision: original.revision + 1 }],
    deleteTables: [2],
  });
  await page.getByRole("link", { name: "Historial de simulaciones" }).click();
  await expect(page).toHaveURL(/\/simulations\/history$/);
  await page.reload();
  await page.getByRole("list", { name: "Historial de simulaciones" }).getByRole("button", { name: "Ver comparación" }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("100,000 partidas comparadas")).toBeVisible();
  await dialog.getByText("Diseños originales de las tablas", { exact: true }).click();
  const layout = dialog.getByRole("list", { name: "Tabla 1", exact: true });
  await expect(layout.getByRole("listitem").first()).toContainText("Carta 1");
  await expect(dialog.getByRole("list", { name: "Tabla 2", exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  expect((await readSimulations(page)).simulations).toEqual(saved.simulations);

  await page.getByRole("button", { name: "Eliminar todas las comparaciones" }).click();
  await expect(dialog).toHaveAccessibleDescription(/2 comparaciones guardadas/);
  const other = await context.newPage();
  await other.goto("/simulations/history");
  await other.getByRole("list", { name: "Historial de simulaciones" }).waitFor();
  const late = { ...random, id: "c6100ab1-cf0d-4ffb-a39a-37278cc7be55", savedAt: new Date().toISOString() };
  await other.evaluate(async (record) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("loteria", 1);
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction("simulations", "readwrite");
        transaction.objectStore("simulations").add(record);
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
      });
    } finally { db.close(); }
  }, late);
  await page.getByRole("banner").getByRole("combobox", { name: "Idioma" }).selectOption("en-US");
  await expect(dialog).toHaveAccessibleDescription(/2 saved comparisons/);
  await dialog.getByRole("button", { name: "Delete all comparisons" }).click();
  const remaining = page.getByRole("list", { name: "Simulation history" }).getByRole("listitem");
  await expect(remaining).toHaveCount(1);
  expect((await readSimulations(page)).simulations).toEqual([late]);
  await remaining.getByRole("button", { name: "Delete comparison" }).click();
  await dialog.getByRole("button", { name: "Delete comparison" }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole("banner").getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(page.getByText("Todavía no hay comparaciones guardadas.")).toBeVisible();
  expect(await readSimulations(page)).toEqual({ simulations: [], rounds: [finishedFixture(1)] });

  await page.getByRole("link", { name: "Volver a simulaciones" }).click();
  await expect(page).toHaveURL(/\/simulations$/);
  await expect.poll(() => committedLanguage(page)).toBe("es-MX");
  await writeRoundFixtures(page, { tables });
  await page.reload();
  await page.getByRole("checkbox", { name: "Tabla 1" }).check();
  await page.getByRole("checkbox", { name: "Tabla 2" }).check();
  await page.getByLabel("Partidas por simular").fill("1");
  await page.getByRole("button", { name: "Ejecutar simulación" }).click();
  await expect(page.getByText("1 partida comparada")).toBeVisible();
});

test("keeps a running worker and progress through focus, scrolling, and language changes", async ({ page, browserName }) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    // Gate replies from a real worker so interaction can be exercised before completion.
    class GatedWorker extends NativeWorker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        let staged: MessageEvent | undefined;
        let released = false;
        window.addEventListener("release-simulation", () => {
          released = true;
          if (staged) this.dispatchEvent(new MessageEvent("message", { data: staged.data }));
        }, { once: true });
        this.addEventListener("message", (event) => {
          if (event.data.type === "complete" && !released) {
            event.stopImmediatePropagation();
            staged = event;
            this.dispatchEvent(new MessageEvent("message", { data: {
              type: "progress", runId: event.data.runId, completed: 1, total: 2,
            } }));
          }
        });
      }
      override postMessage(message: unknown) {
        document.documentElement.dataset.simulationRuns =
          String(Number(document.documentElement.dataset.simulationRuns ?? 0) + 1);
        super.postMessage(message);
      }
    }
    window.Worker = GatedWorker;
  });

  await page.goto("/simulations");
  await expect(page.getByText("Add 2 more tables to run a simulation.")).toBeVisible();
  const extra = Array.from({ length: 9 }, (_, index) => {
    const cells = [...layouts.A.cells.slice(0, 14), 20, 21 + index];
    return { ...tables[0], id: index + 4, cells, setKey: cells.join(",") };
  });
  await writeRoundFixtures(page, { tables: [...tables, ...extra] });
  await page.reload();
  await page.getByLabel("Random sampling").check();
  await page.getByLabel("Rounds to simulate").fill("2");
  await page.getByRole("button", { name: "Run simulation" }).click();
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "1");
  const language = page.getByRole("combobox", { name: "Language" });
  await language.selectOption("es-MX");
  await expect(page.getByRole("progressbar", { name: "Progreso de la simulación" })).toHaveAttribute("value", "1");
  await expect(page.locator("html")).toHaveAttribute("data-simulation-runs", "1");
  await page.getByRole("link", { name: "Historial de simulaciones" }).focus();
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(page.getByRole("button", { name: "Cancelar simulación" })).toBeFocused();
  const config = page.getByRole("region", { name: "Tablas elegibles" });
  await config.getByRole("list", { name: "Tablas" }).getByRole("heading", { name: "Tabla 12" }).scrollIntoViewIfNeeded();
  expect(await config.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "1");
  await page.evaluate(() => window.dispatchEvent(new Event("release-simulation")));
  await expect(page.getByText("2 partidas comparadas")).toBeVisible();

  await page.getByRole("link", { name: "Tablas", exact: true }).click();
  const prompt = page.getByRole("dialog");
  await prompt.getByRole("button", { name: "Conservar comparación" }).click();
  await expect(page.getByText("2 partidas comparadas")).toBeVisible();
  await page.getByRole("link", { name: "Tablas", exact: true }).click();
  await prompt.getByRole("button", { name: "Descartar comparación" }).click();
  await expect(page).toHaveURL(/\/tables$/);
  expect((await readSimulations(page)).simulations).toEqual([]);
});
