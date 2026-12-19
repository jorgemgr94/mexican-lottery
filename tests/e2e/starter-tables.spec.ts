import { expect, test } from "@playwright/test";
import { starterTables } from "../../src/domain/starterTables";

test("fresh profiles have 26 named tables that can play and survive reload", async ({ page }) => {
  await page.goto("/rounds");
  const tables = page.getByRole("list", { name: "Tables", exact: true });
  await expect(tables.getByRole("checkbox")).toHaveCount(26);
  await expect(page.getByText("Tabla 1", { exact: true })).toBeVisible();
  await expect(page.getByText("Tabla 26", { exact: true })).toBeVisible();
  const actual = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const open = indexedDB.open("loteria", 1);
      open.onsuccess = () => resolve(open.result);
    });
    try {
      return await new Promise<number[][]>((resolve) => {
        const request = db.transaction("tables").objectStore("tables").getAll();
        request.onsuccess = () => resolve(request.result.map((table) => table.cells));
      });
    } finally {
      db.close();
    }
  });
  expect(actual).toEqual(starterTables);
  // Click the artwork itself, away from the checkbox and heading.
  const first = tables.getByRole("checkbox", { name: "Tabla 1", exact: true });
  const artwork = tables.getByRole("list", { name: "Tabla 1", exact: true }).locator("img").first();
  await expect(artwork).toBeVisible();
  const bounds = (await artwork.boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await expect(first).toBeChecked();
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await expect(first).not.toBeChecked();
  await page.getByRole("button", { name: "Select all 26 tables" }).click();
  await expect(page.getByText("26 tables selected", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Start round", exact: true }).click();
  const ranked = page.getByRole("region", { name: "Tables by marked cards" });
  await expect(ranked.getByRole("heading", { name: "Tabla 1", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Draw card", exact: true }).click();
  await expect(page.getByText("1 drawn", { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText("1 drawn", { exact: true })).toBeVisible();
  await page.goto("/tables");
  await expect(page.getByText("26 saved tables", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(page.getByText("Tabla 26", { exact: true })).toBeVisible();
});

test("existing starter slots are replaced once and additional tables and later edits remain", async ({
  page,
}) => {
  await page.goto("/tables");
  await expect(page.getByText("26 saved tables", { exact: true })).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const open = indexedDB.open("loteria", 1);
      open.onsuccess = () => resolve(open.result);
    });
    const tx = db.transaction(["tables", "counters"], "readwrite");
    tx.objectStore("tables").clear();
    tx.objectStore("tables").put({
      id: 99,
      cells: Array.from({ length: 16 }, (_, i) => i + 1),
      setKey: Array.from({ length: 16 }, (_, i) => i + 1).join(","),
      revision: 1,
      createdAt: "2026-12-17",
      updatedAt: "2026-12-17",
    });
    tx.objectStore("counters").delete("starter-tables-v2");
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
    });
    db.close();
  });
  await page.reload();
  await expect(page.getByText("27 saved tables", { exact: true })).toBeVisible();
  await expect(page.getByText("Table 99", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Edit Tabla 1", exact: true }).click();
  await page.getByRole("button", { name: "Delete table", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete table", exact: true }).click();
  await expect(page).toHaveURL(/\/tables$/);
  await page.reload();
  await expect(page.getByText("26 saved tables", { exact: true })).toBeVisible();
});
