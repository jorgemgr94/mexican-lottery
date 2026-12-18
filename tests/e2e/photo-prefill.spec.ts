import sharp from "sharp";
import { expect, type Page } from "@playwright/test";
import { test } from "./empty-collection";
import { suggestedCells } from "../fixtures/recognition";

const image = {
  name: "original-grid.png", mimeType: "image/png",
  buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAMCAIAAADkharWAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAGElEQVQokWNQ8FpMEmIY1eA1GkoK2MIAAGAVycG8579KAAAAAElFTkSuQmCC", "base64"),
};
const endpoint = "**/api/tables/prefill";

async function selectCard(page: Page, index: number, card: number) {
  await page.getByRole("list", { name: /Table layout|Diseño de la tabla/ }).getByRole("button").nth(index).click();
  await page.getByRole("dialog").getByRole("button", { name: new RegExp(`^(Card|Carta) ${card},`) }).click();
}

test("previews locally, switches language during analysis and reviews corrections before explicitly saving", async ({ page }) => {
  let requests = 0;
  let release!: () => void;
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route(endpoint, async (route) => {
    requests++;
    const body = route.request().postDataBuffer()?.toString("latin1");
    expect(body).toContain('name="photo"; filename="table.jpg"');
    expect(body).toContain("Content-Type: image/jpeg");
    expect(body).not.toContain(image.name);
    await held;
    await route.fulfill({ json: { cells: suggestedCells } });
  });
  await page.goto("/tables");
  await expect(page.getByRole("link", { name: "Add table" })).toBeVisible();
  await page.getByRole("link", { name: "Start from photo" }).click();
  await page.getByLabel("Upload photo").setInputFiles(image);
  await expect(page.getByRole("img", { name: "Selected table photo" })).toBeVisible();
  await expect(page.getByText(/external recognition provider/)).toBeVisible();
  expect(requests).toBe(0);
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await expect.poll(() => requests).toBe(1);
  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(page.getByText("Analizando la foto…", { exact: true })).toBeVisible();
  await expect(page.getByText(/proveedor externo/)).toBeVisible();
  expect(requests).toBe(1);
  release();

  await expect(page.getByText(/Revisa las sugerencias/)).toBeVisible();
  const cells = page.getByRole("list", { name: "Diseño de la tabla" }).getByRole("button");
  await expect(cells.nth(1)).toHaveAttribute("data-conflict", "true");
  await expect(cells.nth(2)).toHaveAttribute("data-conflict", "true");
  await expect(cells.nth(3)).toHaveAttribute("data-conflict", "true");
  const other = await page.context().newPage();
  await other.goto("/tables");
  await expect(other.getByRole("link", { name: /Add table|Agregar tabla/ })).toBeVisible();
  await expect(other.getByText(/No saved tables yet|Todavía no hay tablas guardadas/)).toBeVisible();
  await other.close();

  await selectCard(page, 2, 3);
  await selectCard(page, 3, 4);
  await page.getByRole("button", { name: "Guardar tabla" }).click();
  await expect(page).toHaveURL(/\/tables\/1$/);
  await page.reload();
  await expect(cells.nth(2)).toHaveAccessibleName(/Carta 3, La Dama$/);
  await expect(cells.nth(3)).toHaveAccessibleName(/Carta 4, El Catrín$/);
  await page.getByRole("link", { name: "Volver a las tablas" }).click();
  await expect(page.getByRole("link", { name: "Empezar con una foto" })).toBeVisible();
  expect(requests).toBe(1);
});

test("keeps manual edits on denied capture, invalid images, non-JSON errors and replacement cancellation", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () => Promise.reject(new DOMException("mock denial", "NotAllowedError")),
    });
  });
  let attempts = 0;
  let release!: () => void;
  let releaseError!: () => void;
  const heldError = new Promise<void>((resolve) => { releaseError = resolve; });
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route(endpoint, async (route) => {
    attempts++;
    if (attempts === 1) await route.fulfill({ status: 502, contentType: "text/html", body: "<h1>private diagnostic</h1>" });
    else if (attempts === 2) {
      await heldError;
      await route.fulfill({ status: 504, json: { error: { code: "TIMEOUT", message: "private diagnostic" } } });
    }
    else {
      if (attempts === 3) await held;
      await route.fulfill({ json: { cells: suggestedCells } });
    }
  });

  await page.goto("/tables/new");
  await selectCard(page, 0, 20);
  const first = page.getByRole("list", { name: /Table layout|Diseño de la tabla/ }).getByRole("button").first();
  await page.getByRole("button", { name: "Start from photo" }).click();
  const photo = page.getByRole("region", { name: /Photo prefill|Llenar con una foto/ });
  await page.getByRole("button", { name: "Open camera" }).click();
  await expect(photo.getByRole("alert")).toContainText("Camera access is unavailable");
  await page.getByLabel("Upload photo").setInputFiles({ ...image, buffer: Buffer.from("invalid image") });
  await expect(photo.getByRole("alert")).toContainText("This photo could not be opened");
  expect(attempts).toBe(0);
  await page.getByLabel("Upload photo").setInputFiles(image);
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await expect(photo.getByRole("alert")).toContainText("Photo analysis failed");
  await page.getByRole("button", { name: "Retry analysis" }).click();
  await expect.poll(() => attempts).toBe(2);
  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(first).toHaveAccessibleName(/Carta 20, El Pájaro$/);
  releaseError();
  await expect(photo.getByRole("alert")).toContainText("El análisis tardó demasiado");
  await page.getByRole("combobox", { name: "Idioma" }).selectOption("en-US");
  await page.getByRole("button", { name: "Retry analysis" }).click();
  await expect.poll(() => attempts).toBe(3);
  await page.getByRole("combobox", { name: "Language" }).selectOption("es-MX");
  await expect(first).toHaveAccessibleName(/Carta 20, El Pájaro$/);
  release();
  const prompt = page.getByRole("dialog", { name: /Replace this draft|Reemplazar este borrador/ });
  await prompt.getByRole("button", { name: "Conservar borrador actual" }).click();
  await expect(prompt).toHaveCount(0);
  await expect(first).toHaveAccessibleName(/Carta 20, El Pájaro$/);
  expect(attempts).toBe(3);
  await page.getByRole("combobox", { name: "Idioma" }).selectOption("en-US");
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await prompt.getByRole("button", { name: "Replace draft" }).click();
  await expect(first).toHaveAccessibleName(/Card 1, El Gallo$/);
  await expect(photo.getByRole("alert")).toHaveCount(0);
  expect(attempts).toBe(4);
});

test("ignores obsolete results after selecting another photo and returning to manual editing", async ({ page }) => {
  let requests = 0;
  const releases = new Map<number, () => void>();
  await page.route(endpoint, async (route) => {
    const id = ++requests;
    await new Promise<void>((resolve) => releases.set(id, resolve));
    await route.fulfill({ json: { cells: suggestedCells } }).catch(() => {});
  });
  await page.goto("/tables/new");
  await selectCard(page, 0, 20);
  await page.getByRole("button", { name: "Start from photo" }).click();
  const upload = page.getByLabel("Upload photo");
  await upload.setInputFiles(image);
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await expect.poll(() => requests).toBe(1);
  await upload.setInputFiles({ ...image, name: "second.png" });
  await expect(page.getByRole("button", { name: "Analyze photo" })).toBeEnabled();
  releases.get(1)?.();
  await page.getByRole("button", { name: "Analyze photo" }).click();
  await expect.poll(() => requests).toBe(2);
  await selectCard(page, 1, 21);
  releases.get(2)?.();
  await expect(page.getByRole("button", { name: "Start from photo" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Table layout" }).getByRole("button").nth(1)).toHaveAccessibleName(/Card 21, La Mano$/);
  await expect(page.getByText("2 of 16 cells filled")).toBeVisible();
});

test("normalizes orientation and JPEG size before upload and handles size and rate-limit responses", async ({ page }) => {
  const source = await sharp({ create: { width: 2500, height: 1250, channels: 3, background: "orange" } })
    .jpeg().withMetadata({ orientation: 6 }).toBuffer();
  let attempts = 0;
  await page.route(endpoint, async (route) => {
    attempts++;
    switch (attempts) {
      case 1:
        await route.fulfill({ status: 413, json: { error: { code: "TOO_LARGE", message: "private" } } });
        break;
      case 2:
        await route.fulfill({ status: 429, headers: { "retry-after": "2" },
          json: { error: { code: "RATE_LIMITED", message: "private" } } });
        break;
      default:
        await route.fulfill({ status: 503, json: { error: { code: "UNAVAILABLE", message: "private" } } });
    }
  });
  await page.goto("/tables/new/photo");
  await page.getByLabel("Upload photo").setInputFiles({ name: "rotated.jpg", mimeType: "image/jpeg", buffer: source });
  await page.getByRole("button", { name: "Analyze photo" }).click();
  const preview = page.getByRole("img", { name: "Selected table photo" });
  const data = await preview.evaluate(async (element: HTMLImageElement) => {
    const blob = await (await fetch(element.src)).blob();
    return { type: blob.type, bytes: Array.from(new Uint8Array(await blob.arrayBuffer())) };
  });
  expect(data.type).toBe("image/jpeg");
  expect(data.bytes.length).toBeLessThanOrEqual(3_000_000);
  const normalized = await sharp(Buffer.from(data.bytes)).metadata();
  expect(normalized).toMatchObject({ format: "jpeg", width: 1024, height: 2048 });
  expect(normalized.exif).toBeUndefined();
  const alert = page.getByRole("region", { name: "Photo prefill" }).getByRole("alert");
  await expect(alert).toContainText("This photo is too large.");
  const retry = page.getByRole("button", { name: "Retry analysis" });
  await retry.click();
  await expect(alert).toContainText("Photo analysis is busy.");
  await expect(retry).toBeDisabled();
  await expect(retry).toBeEnabled();
  await retry.click();
  await expect(alert).toContainText("Photo analysis is unavailable.");
  await page.getByRole("button", { name: "Continue manually" }).click();
  await expect(page.getByRole("list", { name: "Table layout" }).getByRole("button").first()).toBeFocused();
  expect(attempts).toBe(3);
});

test("captures a frame for local preview and releases the camera", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Chromium supplies the synthetic camera stream");
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: () => {
        const canvas = document.createElement("canvas");
        canvas.width = 160;
        canvas.height = 120;
        const context = canvas.getContext("2d")!;
        context.fillStyle = "#366";
        context.fillRect(0, 0, 160, 120);
        const stream = canvas.captureStream(15);
        const track = stream.getVideoTracks()[0];
        const stop = track.stop.bind(track);
        track.stop = () => {
          document.documentElement.dataset.cameraStopped = "yes";
          stop();
        };
        return Promise.resolve(stream);
      },
    });
  });
  let uploads = 0;
  await page.route(endpoint, (route) => { uploads++; return route.abort(); });
  await page.goto("/tables/new/photo");
  await page.getByRole("button", { name: "Open camera" }).click();
  await page.getByRole("button", { name: "Take photo" }).click();
  await expect(page.getByRole("img", { name: "Selected table photo" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-camera-stopped", "yes");
  expect(uploads).toBe(0);
});
