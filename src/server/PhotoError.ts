import type { PhotoErrorCode } from "@/domain/prefill";

export class PhotoError extends Error {
  constructor(readonly code: PhotoErrorCode, readonly retryAfter?: string) {
    super(code);
  }
}
