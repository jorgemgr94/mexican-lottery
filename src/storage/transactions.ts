import { unwrap, type IDBPTransaction, type StoreNames } from "idb";
import type { LoteriaDatabase, LoteriaSchema } from "./schema";

type StorageErrorCode = "unavailable" | "stale" | "aborted" | "quota";

export class StorageError extends Error {
  readonly retryable: boolean;

  constructor(readonly code: StorageErrorCode, cause?: unknown) {
    super(`Local storage operation failed (${code})`, { cause });
    this.name = "StorageError";
    this.retryable = code !== "stale";
  }
}

export function toStorageError(cause: unknown): StorageError {
  if (cause instanceof StorageError) return cause;
  const name = cause instanceof Error || cause instanceof DOMException ? cause.name : undefined;
  switch (name) {
    case "QuotaExceededError": return new StorageError("quota", cause);
    case "AbortError": return new StorageError("aborted", cause);
    case "VersionError":
    case "InvalidStateError": return new StorageError("stale", cause);
    default: return new StorageError("unavailable", cause);
  }
}

export async function withTransaction<
  Names extends readonly StoreNames<LoteriaSchema>[],
  Mode extends "readonly" | "readwrite",
  Result,
>(
  database: LoteriaDatabase,
  stores: Names,
  mode: Mode,
  operation: (transaction: IDBPTransaction<LoteriaSchema, Names, Mode>) => Promise<Result>,
): Promise<Result> {
  try {
    const transaction = database.transaction(stores, mode);
    // idb's done promise can reject on a request error before rollback ends.
    void transaction.done.catch(() => {});
    const native = unwrap(transaction);
    const completion = new Promise<void>((resolve, reject) => {
      native.addEventListener("complete", () => resolve(), { once: true });
      native.addEventListener("abort", () => reject(
        native.error ?? new DOMException("Transaction aborted", "AbortError"),
      ), { once: true });
    });
    void completion.catch(() => {});
    try {
      const value = await operation(transaction);
      await completion;
      return value;
    } catch (cause) {
      try {
        transaction.abort();
      } catch {
        // The browser may have already ended the transaction.
      }
      await completion.catch(() => {});
      throw cause;
    }
  } catch (cause) {
    throw toStorageError(cause);
  }
}
