import { expect } from "@playwright/test";
import { test } from "./empty-collection";

test("fills a table continuously, undoes, switches language and saves explicitly", async ({ page }) => {
  await page.goto("/tables/new");
  const choices = page.getByRole("list", { name: "Pick cards in order" });
  await expect(choices.getByRole("button")).toHaveCount(54);
  await choices.getByRole("button", { name: "Card 1, El Gallo", exact: true }).click();
  await page.getByRole("button", { name: "Undo last selection" }).click();
  await expect(page.getByText("0 of 16 cells filled", { exact: true })).toBeVisible();
  for (let number = 1; number <= 8; number++) {
    await choices.getByRole("button", { name: new RegExp(`^Card ${number},`) }).click();
  }
  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(page.getByText("8 de 16 casillas llenas", { exact: true })).toBeVisible();
  const spanish = page.getByRole("list", { name: "Elegir cartas en orden" });
  for (let number = 9; number <= 16; number++) {
    await spanish.getByRole("button", { name: new RegExp(`^Carta ${number},`) }).click();
  }
  await expect(page.getByText("Las 16 casillas están llenas. Revisa y guarda tu tabla.")).toBeVisible();
  await page.getByRole("button", { name: "Guardar tabla" }).click();
  await expect(page).toHaveURL(/\/tables\/1$/);
  await expect(page.getByRole("link", { name: "Agregar otra tabla" })).toBeVisible();
  await page.reload();
  await expect(page.getByText("16 de 16 casillas llenas", { exact: true })).toBeVisible();
});

test("searches the deck by original name after a local rename", async ({ page }) => {
  await page.goto("/cards");
  await page.getByRole("button", { name: "Card 54, La Rana", exact: true }).click();
  await page.getByRole("textbox", { name: "Card name" }).fill("Ranita");
  await page.getByRole("button", { name: "Save card", exact: true }).click();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("searchbox", { name: "Find a card by number or name" }).fill("la rana");
  await expect(page.getByRole("list", { name: "Card library" }).getByRole("button")).toHaveCount(1);
  await page.getByRole("button", { name: "Card 54, Ranita" }).click();
  await page.getByRole("button", { name: "Restore original name" }).click();
  await page.getByRole("button", { name: "Save card", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Card name" })).toHaveValue("La Rana");
});
