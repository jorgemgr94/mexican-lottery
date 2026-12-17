import { z } from "zod";
import { deckSize, tableSize } from "./collection";

export const photoMaxEdge = 2048;
export const photoMaxBytes = 3_000_000;
export const photoMaxBodyBytes = 3_200_000;

export const photoSuggestion = z.strictObject({
  cells: z.array(z.number().int().min(1).max(deckSize).nullable()).length(tableSize),
});
export type PhotoSuggestion = z.infer<typeof photoSuggestion>;

export const photoErrorCodes = [
  "INVALID_INPUT", "ORIGIN_DENIED", "TOO_LARGE", "UNSUPPORTED_IMAGE", "NO_GRID",
  "RATE_LIMITED", "INVALID_RESPONSE", "UNAVAILABLE", "TIMEOUT",
] as const;
export type PhotoErrorCode = (typeof photoErrorCodes)[number];

export const photoErrorResponse = z.strictObject({
  error: z.strictObject({ code: z.enum(photoErrorCodes), message: z.string() }),
});
