import { APIConnectionTimeoutError } from "openai";
import sharp from "sharp";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { completedRecognition, refusal, suggestedCells } from "../fixtures/recognition";

const { create } = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("openai", () => ({
  default: class OpenAI { responses = { create }; },
  APIConnectionTimeoutError: class extends Error {},
}));

import { POST } from "../../src/app/api/tables/prefill/route";

const origin = "https://app.example";
let jpeg: Buffer;

function request(body: BodyInit, headers: HeadersInit = {}) {
  return new Request(`${origin}/api/tables/prefill`, {
    method: "POST", headers: { origin, ...headers }, body, duplex: "half",
  } as RequestInit);
}

function photo(bytes = jpeg, type = "image/jpeg") {
  const body = new FormData();
  body.append("photo", new Blob([new Uint8Array(bytes)], { type }), "private-name.jpg");
  return body;
}

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("no-store");
  const data = await response.json();
  expect(data).toEqual({ error: { code, message: expect.any(String) } });
  expect(JSON.stringify(data)).not.toMatch(/private|secret|diagnostic/i);
}

beforeAll(async () => {
  jpeg = await sharp({ create: { width: 32, height: 20, channels: 3, background: "red" } })
    .jpeg().withMetadata({ orientation: 1 }).toBuffer();
});
beforeEach(() => {
  vi.stubEnv("OPENAI_API_KEY", "mock-key");
  create.mockReset();
  create.mockResolvedValue(completedRecognition());
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("photo prefill route", () => {
  it("returns only ordered suggestions and passes a metadata-free JPEG to the provider", async () => {
    const response = await POST(request(photo()));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ cells: suggestedCells });
    const [call] = create.mock.calls[0];
    expect(JSON.stringify(call)).not.toContain("private-name.jpg");
    const image = call.input[0].content[0].image_url.split(",")[1];
    expect((await sharp(Buffer.from(image, "base64")).metadata()).exif).toBeUndefined();
    expect(console.info).toHaveBeenCalledWith(expect.objectContaining({
      requestId: expect.any(String), durationMs: expect.any(Number), outcome: "OK",
    }));
  });

  it("rejects cross-origin and missing origin requests before provider use", async () => {
    await expectError(await POST(request(photo(), { origin: "https://elsewhere.example" })), 403, "ORIGIN_DENIED");
    await expectError(await POST(new Request(`${origin}/api/tables/prefill`, {
      method: "POST", body: photo(),
    })), 403, "ORIGIN_DENIED");
    expect(create).not.toHaveBeenCalled();
  });

  it("uses the incoming host when the framework URL uses an internal hostname", async () => {
    const local = (origin: string) => new Request("http://localhost:3000/api/tables/prefill", {
      method: "POST", headers: { host: "127.0.0.1:3000", origin }, body: photo(),
    });
    expect((await POST(local("http://127.0.0.1:3000"))).status).toBe(200);
    await expectError(await POST(local("http://localhost:3000")), 403, "ORIGIN_DENIED");
    await expectError(await POST(local("https://127.0.0.1:3000")), 403, "ORIGIN_DENIED");
    expect(create).toHaveBeenCalledTimes(1);
  });

  it("requires exactly one file and rejects malformed multipart", async () => {
    const extra = photo();
    extra.append("extra", "private");
    const doubled = photo();
    doubled.append("photo", new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }), "extra.jpeg");
    const field = new FormData();
    field.append("photo", "text");
    for (const body of [extra, doubled, field, photo(Buffer.alloc(0))]) {
      await expectError(await POST(request(body)), 400, "INVALID_INPUT");
    }
    await expectError(await POST(request("broken", { "content-type": "multipart/form-data; boundary=bad" })), 400, "INVALID_INPUT");
    expect(create).not.toHaveBeenCalled();
  });

  it("bounds the file, declared length and actual streamed body", async () => {
    await expectError(await POST(request(photo(Buffer.alloc(3_000_001)))), 413, "TOO_LARGE");
    await expectError(await POST(request(photo(), { "content-length": "3200001" })), 413, "TOO_LARGE");
    const streamed = new ReadableStream<Uint8Array>({
      start(stream) {
        for (let index = 0; index < 4; index++) stream.enqueue(new Uint8Array(850_000));
        stream.close();
      },
    });
    await expectError(await POST(request(streamed, {
      "content-type": "multipart/form-data; boundary=large", "content-length": "100",
    })), 413, "TOO_LARGE");
    expect(create).not.toHaveBeenCalled();
  });

  it("rejects spoofed, truncated and oversized decoded images", async () => {
    const png = await sharp(jpeg).png().toBuffer();
    const wide = await sharp({ create: { width: 2049, height: 2, channels: 3, background: "red" } }).jpeg().toBuffer();
    for (const body of [photo(png), photo(jpeg.subarray(0, -10)), photo(jpeg, "image/png")]) {
      await expectError(await POST(request(body)), 415, "UNSUPPORTED_IMAGE");
    }
    await expectError(await POST(request(photo(wide))), 413, "TOO_LARGE");
    expect(create).not.toHaveBeenCalled();
  });

  it("maps refusals, bad output, throttling and provider failures without provider diagnostics", async () => {
    create.mockResolvedValueOnce(refusal).mockResolvedValueOnce({ ...completedRecognition(), output_text: "secret" })
      .mockRejectedValueOnce({ status: 429, headers: new Headers({ "retry-after": "12" }), message: "secret" })
      .mockRejectedValueOnce(new Error("private diagnostic"))
      .mockRejectedValueOnce(new APIConnectionTimeoutError({ message: "private diagnostic" }));
    await expectError(await POST(request(photo())), 422, "NO_GRID");
    await expectError(await POST(request(photo())), 502, "INVALID_RESPONSE");
    const throttled = await POST(request(photo()));
    expect(throttled.headers.get("retry-after")).toBe("12");
    await expectError(throttled, 429, "RATE_LIMITED");
    await expectError(await POST(request(photo())), 503, "UNAVAILABLE");
    await expectError(await POST(request(photo())), 504, "TIMEOUT");
    expect(JSON.stringify(vi.mocked(console.info).mock.calls)).not.toMatch(/private|secret|diagnostic/i);
  });

  it("aborts a slow provider after 20 seconds", async () => {
    const { recognizeTable } = await import("../../src/server/recognizeTable");
    vi.useFakeTimers();
    let aborted = false;
    create.mockImplementation((_request, { signal }: { signal: AbortSignal }) =>
      new Promise((_resolve, reject) => signal.addEventListener("abort", () => {
        aborted = true;
        reject(new Error("private timeout"));
      }, { once: true })));
    const result = expect(recognizeTable(jpeg)).rejects.toMatchObject({ code: "TIMEOUT" });
    await vi.advanceTimersByTimeAsync(20_000);
    await result;
    expect(aborted).toBe(true);
  });

  it("does not call the provider without credentials", async () => {
    vi.stubEnv("OPENAI_API_KEY", "");
    await expectError(await POST(request(photo())), 503, "UNAVAILABLE");
    expect(create).not.toHaveBeenCalled();
  });
});
