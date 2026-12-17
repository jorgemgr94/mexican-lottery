import { expect, test } from "@playwright/test";

test("serves the app shell in a fresh browser context", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Lotería 4×4");
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
});
