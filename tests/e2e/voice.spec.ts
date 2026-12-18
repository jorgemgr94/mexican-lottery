import { expect, type Page } from "@playwright/test";
import { test } from "./empty-collection";
import { activeFixture, writeRoundFixtures } from "./round-fixtures";

async function mockVoice(page: Page) {
  await page.addInitScript(() => {
    const state = globalThis as unknown as {
      voiceCalls: { text: string; lang: string }[]; voiceCancels: number;
    };
    state.voiceCalls = [];
    state.voiceCancels = 0;
    class Utterance {
      text: string;
      lang = "";
      voice = null;
      onend = null;
      onerror = null;
      constructor(text: string) { this.text = text; }
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: Utterance });
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
      getVoices: () => [],
      speak: (utterance: Utterance) => { state.voiceCalls.push({ text: utterance.text, lang: utterance.lang }); },
      cancel: () => { state.voiceCancels++; },
    } });
  });
}

async function play(page: Page) {
  await page.goto("/rounds");
  await expect(page.getByRole("heading", { name: "Rounds", exact: true })).toBeVisible();
  await writeRoundFixtures(page, { active: activeFixture(Array.from({ length: 54 }, (_, i) => i + 1)) });
  await page.goto("/rounds/play");
  await expect(page.getByRole("button", { name: "Draw card", exact: true })).toBeVisible();
}

const calls = (page: Page) => page.evaluate(() =>
  (globalThis as unknown as { voiceCalls: { text: string; lang: string }[] }).voiceCalls);

test("voice starts off, speaks each committed card once and does not replay on reload", async ({ page }) => {
  await mockVoice(page);
  await play(page);
  const voice = page.getByRole("button", { name: "Read card names", exact: true });
  const draw = page.getByRole("button", { name: "Draw card", exact: true });
  await expect(voice).toHaveAttribute("aria-pressed", "false");
  await draw.click();
  await expect(page.getByText("1 drawn", { exact: true })).toBeVisible();
  expect(await calls(page)).toEqual([]);
  await voice.click();
  await expect(voice).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(450);
  await draw.evaluate((button) => { (button as HTMLButtonElement).click(); (button as HTMLButtonElement).click(); });
  await expect(page.getByText("2 drawn", { exact: true })).toBeVisible();
  expect(await calls(page)).toEqual([{ text: "El Diablito", lang: "es-MX" }]);
  await page.getByRole("banner").getByRole("combobox").selectOption("es-MX");
  await expect(page.getByRole("button", { name: "Leer nombres de las cartas", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(await calls(page)).toEqual([{ text: "El Diablito", lang: "es-MX" }]);
  await page.getByRole("banner").getByRole("combobox").selectOption("en-US");
  await voice.click();
  expect(await page.evaluate(() => (globalThis as unknown as { voiceCancels: number }).voiceCancels)).toBeGreaterThan(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Read card names", exact: true })).toHaveAttribute("aria-pressed", "false");
  expect(await calls(page)).toEqual([]);
});

test("a failed save stays silent and a successful retry speaks once", async ({ page }) => {
  await mockVoice(page);
  await play(page);
  await page.getByRole("button", { name: "Read card names", exact: true }).click();
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let fail = true;
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === "active" && fail) { fail = false; throw new DOMException("Voice retry test", "QuotaExceededError"); }
      return put.call(this, value, key);
    };
  });
  await page.getByRole("button", { name: "Draw card", exact: true }).click();
  await expect(page.getByText("The draw could not be saved. Try again.")).toBeVisible();
  expect(await calls(page)).toEqual([]);
  await page.getByRole("button", { name: "Retry draw", exact: true }).click();
  await expect(page.getByText("1 drawn", { exact: true })).toBeVisible();
  expect(await calls(page)).toEqual([{ text: "El Gallo", lang: "es-MX" }]);
});

test("unsupported speech leaves drawing available", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: undefined });
    Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: undefined });
  });
  await play(page);
  await expect(page.getByRole("button", { name: "Read card names", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Draw card", exact: true }).click();
  await expect(page.getByText("1 drawn", { exact: true })).toBeVisible();
});

test("speech errors never turn a committed draw into a failed save", async ({ page }) => {
  await mockVoice(page);
  await play(page);
  await page.evaluate(() => { window.speechSynthesis.speak = () => { throw new Error("Audio unavailable"); }; });
  await page.getByRole("button", { name: "Read card names", exact: true }).click();
  await page.getByRole("button", { name: "Draw card", exact: true }).click();
  await expect(page.getByText("1 drawn", { exact: true })).toBeVisible();
  await expect(page.getByText("Voice could not play. You can keep drawing or toggle voice to retry.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry draw", exact: true })).toHaveCount(0);
});
