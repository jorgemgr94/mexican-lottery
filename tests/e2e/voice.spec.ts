import { expect, type Page } from "@playwright/test";
import { test } from "./empty-collection";
import { activeFixture, readRoundFixtures, writeRoundFixtures } from "./round-fixtures";

type VoiceMock = {
  voiceCalls: { text: string; lang: string }[];
  voiceCancels: number;
  voiceUnlocks: number;
  utterances: { onend: () => void; onerror: () => void }[];
};

async function mockVoice(page: Page) {
  await page.addInitScript(() => {
    const state = globalThis as unknown as VoiceMock;
    state.utterances = [];
    state.voiceCalls = [];
    state.voiceCancels = 0;
    state.voiceUnlocks = 0;
    let inClick = false;
    document.addEventListener(
      "click",
      () => {
        inClick = true;
      },
      true,
    );
    window.addEventListener("click", () => {
      inClick = false;
    });
    class Utterance {
      text: string;
      lang = "";
      voice = null;
      volume = 1;
      onend = () => {};
      onerror = () => {};
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: Utterance });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [],
        speak: (utterance: Utterance) => {
          if (utterance.volume === 0) {
            if (inClick) state.voiceUnlocks++;
            utterance.onend();
            return;
          }
          // Simulate iOS refusing the first asynchronous speech request.
          if (!state.voiceUnlocks) return;
          state.utterances.push(utterance);
          state.voiceCalls.push({ text: utterance.text, lang: utterance.lang });
        },
        cancel: () => {
          state.voiceCancels++;
        },
      },
    });
  });
}

async function play(page: Page, draws = 0) {
  await page.goto("/rounds");
  await expect(page.getByRole("heading", { name: "Rounds", exact: true })).toBeVisible();
  await writeRoundFixtures(page, {
    active: activeFixture(
      Array.from({ length: 54 }, (_, i) => i + 1),
      draws,
    ),
  });
  await page.goto("/rounds/play");
  await expect(page.getByRole("button", { name: "Draw card", exact: true })).toBeVisible();
}

const calls = (page: Page) => page.evaluate(() => (globalThis as unknown as VoiceMock).voiceCalls);

function playbackEvent(page: Page, index: number, event: "onend" | "onerror") {
  return page.evaluate(
    ({ index, event }) => {
      (globalThis as unknown as VoiceMock).utterances[index][event]();
    },
    { index, event },
  );
}

test("voice starts off, speaks each committed card once and does not replay on reload", async ({ page }) => {
  await mockVoice(page);
  await play(page);
  const voice = page.getByRole("button", { name: "Read card names", exact: true });
  const draw = page.getByRole("button", { name: "Draw card", exact: true });
  await expect(voice).toHaveAttribute("aria-pressed", "false");
  await draw.click();
  await expect(page.getByText("1 drawn", { exact: true })).toBeVisible();
  expect(await calls(page)).toEqual([]);
  await expect(draw).toBeEnabled();
  await voice.click();
  await expect(voice).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => (globalThis as unknown as VoiceMock).voiceUnlocks)).toBe(1);
  expect(await calls(page)).toEqual([]);
  await page.waitForTimeout(450);
  await draw.evaluate((button) => {
    (button as HTMLButtonElement).click();
    (button as HTMLButtonElement).click();
  });
  await expect(page.getByText("2 drawn", { exact: true })).toBeVisible();
  expect(await calls(page)).toEqual([{ text: "El Diablito", lang: "es-MX" }]);
  await page.getByRole("banner").getByRole("combobox").selectOption("es-MX");
  await expect(page.getByRole("button", { name: "Leer nombres de las cartas", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await calls(page)).toEqual([{ text: "El Diablito", lang: "es-MX" }]);
  await page.getByRole("banner").getByRole("combobox").selectOption("en-US");
  await voice.click();
  expect(await page.evaluate(() => (globalThis as unknown as VoiceMock).voiceCancels)).toBeGreaterThan(0);
  await expect(draw).toBeEnabled();
  await page.reload();
  await expect(page.getByRole("button", { name: "Read card names", exact: true })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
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
      if (this.name === "active" && fail) {
        fail = false;
        throw new DOMException("Voice retry test", "QuotaExceededError");
      }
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
  await page.getByRole("button", { name: "Read card names", exact: true }).click();
  await page.evaluate(() => {
    window.speechSynthesis.speak = () => {
      throw new Error("Audio unavailable");
    };
  });
  await page.getByRole("button", { name: "Draw card", exact: true }).click();
  await expect(page.getByText("1 drawn", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Voice could not play. You can keep drawing or toggle voice to retry."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry draw", exact: true })).toHaveCount(0);
});

test("voice blocks rapid draws until the name finishes and muting restores silent play", async ({
  page,
  hasTouch,
}) => {
  await mockVoice(page);
  await play(page);
  await page.getByRole("button", { name: "Read card names" }).click();
  await page.getByRole("button", { name: "Draw card", exact: true }).press("Enter");
  const busy = page.getByRole("button", { name: "Calling card…" });
  await expect(busy).toBeDisabled();
  await expect(busy).toBeFocused();
  // Go beyond the independent double-tap guard while speech is still playing.
  await page.waitForTimeout(500);
  await page.keyboard.press("Enter");
  if (hasTouch) await busy.tap({ force: true });
  else await busy.click({ force: true });
  expect((await readRoundFixtures(page)).active?.drawn).toEqual([1]);
  expect(await calls(page)).toEqual([{ text: "El Gallo", lang: "es-MX" }]);
  await page.getByRole("combobox").selectOption("es-MX");
  const calling = page.getByRole("button", { name: "Cantando carta…" });
  await expect(calling).toBeDisabled();
  await playbackEvent(page, 0, "onend");
  const draw = page.getByRole("button", { name: "Sacar carta", exact: true });
  await draw.click();
  await expect(calling).toBeDisabled();
  expect((await calls(page)).map((call) => call.text)).toEqual(["El Gallo", "El Diablito"]);
  expect(await page.evaluate(() => (globalThis as unknown as VoiceMock).voiceCancels)).toBe(0);
  await page.getByRole("button", { name: "Leer nombres de las cartas" }).click();
  await expect(draw).toBeEnabled();
  await page.waitForTimeout(450);
  await draw.click();
  await expect(page.getByText("3 han salido", { exact: true })).toBeVisible();
  await expect(draw).toBeEnabled();
  expect(await calls(page)).toHaveLength(2);
});

test("late callbacks cannot unlock the next announcement and a playback error releases Draw", async ({
  page,
}) => {
  await mockVoice(page);
  await play(page);
  const voice = page.getByRole("button", { name: "Read card names" });
  const draw = page.getByRole("button", { name: "Draw card", exact: true });
  const busy = page.getByRole("button", { name: "Calling card…" });
  await voice.click();
  await draw.click();
  await expect(busy).toBeDisabled();
  await voice.click();
  await voice.click();
  await page.waitForTimeout(450);
  await draw.click();
  await expect(busy).toBeDisabled();
  await playbackEvent(page, 0, "onend");
  await playbackEvent(page, 0, "onerror");
  await expect(busy).toBeDisabled();
  await playbackEvent(page, 1, "onerror");
  await expect(voice).toHaveAttribute("aria-pressed", "false");
  await expect(draw).toBeEnabled();
  await expect(page.getByText(/Voice could not play/)).toBeVisible();
  expect((await readRoundFixtures(page)).active?.drawn).toEqual([1, 2]);
});

test("a stalled browser voice releases Draw and allows a silent next draw", async ({ page }) => {
  await mockVoice(page);
  await page.clock.install();
  await play(page);
  const voice = page.getByRole("button", { name: "Read card names" });
  const draw = page.getByRole("button", { name: "Draw card", exact: true });
  await voice.click();
  await draw.click();
  await expect(page.getByRole("button", { name: "Calling card…" })).toBeDisabled();
  await page.clock.fastForward(8500);
  await expect(voice).toHaveAttribute("aria-pressed", "false");
  await draw.click();
  await expect(page.getByText("2 drawn", { exact: true })).toBeVisible();
  expect(await calls(page)).toHaveLength(1);
});

test("the winning announcement never delays celebration or results", async ({ page }) => {
  await mockVoice(page);
  await play(page, 15);
  await page.getByRole("button", { name: "Read card names" }).click();
  await page.getByRole("button", { name: "Draw card", exact: true }).click();
  await expect(page.getByText("Table 1 wins", { exact: true })).toBeVisible();
  expect(await calls(page)).toEqual([{ text: "La Bandera", lang: "es-MX" }]);
  await page.getByRole("button", { name: "View result" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
