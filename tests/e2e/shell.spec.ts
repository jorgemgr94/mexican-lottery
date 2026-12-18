import { expect } from "@playwright/test";
import { test } from "./empty-collection";

test("serves the app shell in a fresh browser context", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Rounds");
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
});
