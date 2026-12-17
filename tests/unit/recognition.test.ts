import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { completedRecognition, refusal, suggestedCells } from "../fixtures/recognition";

const { create, client } = vi.hoisted(() => {
  const create = vi.fn();
  return { create, client: vi.fn(function () { return { responses: { create } }; }) };
});
vi.mock("server-only", () => ({}));
vi.mock("openai", () => ({ default: client, APIConnectionTimeoutError: class extends Error {} }));

import { recognizeTable } from "../../src/server/recognizeTable";

const jpeg = Buffer.from("mock JPEG");

beforeEach(() => {
  create.mockReset();
  client.mockClear();
  vi.stubEnv("OPENAI_API_KEY", "mock-key");
  vi.stubEnv("OPENAI_VISION_MODEL", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("recognition adapter", () => {
  it("requests printed-number priority, artwork fallback and explicit uncertainty, preserving ordered gaps and duplicates", async () => {
    create.mockResolvedValue(completedRecognition());
    await expect(recognizeTable(jpeg)).resolves.toEqual({ cells: suggestedCells });
    expect(client).toHaveBeenCalledWith({ apiKey: "mock-key", maxRetries: 0, timeout: 20_000 });
    expect(create).toHaveBeenCalledTimes(1);
    const [request, options] = create.mock.calls[0];
    expect(options.signal).toBeInstanceOf(AbortSignal);
    expect(request).toMatchObject({
      model: "gpt-5.4-mini-2026-03-17", store: false, background: false,
      input: [{ role: "user", content: [{ type: "input_image", detail: "high", image_url: `data:image/jpeg;base64,${jpeg.toString("base64")}` }] }],
      text: { format: { type: "json_schema", strict: true, schema: {
        additionalProperties: false, required: ["cells"], properties: { cells: { minItems: 16, maxItems: 16 } },
      } } },
    });
    expect(request.instructions).toMatch(/prioritize legible printed/i);
    expect(request.instructions).toMatch(/familiar lotería artwork/i);
    expect(request.instructions).toMatch(/null for ambiguous/i);
    expect(request.instructions).toMatch(/row-major/i);
  });

  it("honors the server model override", async () => {
    vi.stubEnv("OPENAI_VISION_MODEL", "preview-vision");
    create.mockResolvedValue(completedRecognition());
    await recognizeTable(jpeg);
    expect(create.mock.calls[0][0].model).toBe("preview-vision");
  });

  it.each([
    { ...completedRecognition(), output_text: "broken JSON" },
    { ...completedRecognition(), output_text: JSON.stringify({ cells: suggestedCells, extra: true }) },
    completedRecognition([1, null]),
    completedRecognition([55, ...suggestedCells.slice(1)]),
    completedRecognition([1.5, ...suggestedCells.slice(1)]),
    completedRecognition(["1" as unknown as number, ...suggestedCells.slice(1)]),
    { ...completedRecognition(), status: "incomplete" },
    { status: "completed" },
  ])("rejects malformed or incomplete output", async (response) => {
    create.mockResolvedValue(response);
    await expect(recognizeTable(jpeg)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it.each([refusal, completedRecognition(Array<null>(16).fill(null))])("handles refusal and unrecognized grids", async (response) => {
    create.mockResolvedValue(response);
    await expect(recognizeTable(jpeg)).rejects.toMatchObject({ code: "NO_GRID" });
  });
});
