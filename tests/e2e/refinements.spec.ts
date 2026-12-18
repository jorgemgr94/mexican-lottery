import { expect, test } from "@playwright/test";

test("only navbar language control remains and table search is confined to the drawer", async ({ page }) => {
  await page.goto("/tables/1");
  await expect(page.getByRole("heading", { name: "Edit Tabla 1" })).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveCount(0);
  await expect(page.getByRole("combobox")).toHaveCount(1);
  await page.getByRole("list", { name: "Table layout" }).getByRole("button").first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByRole("searchbox")).toHaveCount(1);
  await expect(drawer.getByRole("combobox")).toHaveCount(0);
  await page.getByRole("banner").getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(drawer).toHaveAccessibleName("Elige una carta");
  await expect(page.getByRole("combobox")).toHaveCount(1);
});

test("simulation can select every table and uses the new app icon", async ({ page, request }) => {
  await page.goto("/simulations");
  await expect(page.getByRole("checkbox")).toHaveCount(26);
  await page.getByRole("button", { name: "Select all 26 tables" }).click();
  await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(26);
  await expect(page.getByText("26 tables selected", { exact: true })).toBeVisible();
  await page.getByRole("radio", { name: "Random sampling", exact: true }).check();
  await expect(page.getByRole("button", { name: "Select all 26 tables" })).toHaveCount(0);
  const icon = await request.get("/icon.svg");
  expect(icon.ok()).toBe(true);
  expect(await icon.text()).toContain("#114C3E");
  await expect(page.locator('link[rel="icon"]').first()).toHaveAttribute("href", /icon\.svg/);
});
