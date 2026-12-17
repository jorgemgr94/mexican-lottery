import type { PhotoErrorCode } from "@/domain/prefill";
import { PhotoError } from "@/server/PhotoError";
import { recognizeTable } from "@/server/recognizeTable";
import { validatePhoto } from "@/server/validatePhoto";

export const runtime = "nodejs";
export const maxDuration = 30;

const errors = {
  INVALID_INPUT: [400, "Select one valid image."],
  ORIGIN_DENIED: [403, "Reopen the editor on the app origin."],
  TOO_LARGE: [413, "Choose a smaller image."],
  UNSUPPORTED_IMAGE: [415, "Choose an image the browser can convert to JPEG."],
  NO_GRID: [422, "No table found. Try another photo or enter cards manually."],
  RATE_LIMITED: [429, "Try again later or enter cards manually."],
  INVALID_RESPONSE: [502, "The provider did not return a complete grid."],
  UNAVAILABLE: [503, "Recognition is unavailable. Enter cards manually."],
  TIMEOUT: [504, "Recognition timed out. Retry or enter cards manually."],
} satisfies Record<PhotoErrorCode, [number, string]>;

export async function POST(request: Request) {
  const requestId = crypto.randomUUID();
  const started = performance.now();
  const headers = new Headers({ "Cache-Control": "no-store" });
  let outcome: PhotoErrorCode | "OK" = "OK";
  try {
    const photo = await validatePhoto(request);
    const suggestion = await recognizeTable(photo, request.signal);
    return Response.json(suggestion, { headers });
  } catch (error) {
    outcome = error instanceof PhotoError ? error.code : "UNAVAILABLE";
    if (error instanceof PhotoError && error.retryAfter) headers.set("Retry-After", error.retryAfter);
    const [status, message] = errors[outcome];
    return Response.json({ error: { code: outcome, message } }, { status, headers });
  } finally {
    console.info({ requestId, durationMs: Math.round(performance.now() - started), outcome });
  }
}
