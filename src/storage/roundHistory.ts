import { isTableId } from "@/domain/collection";
import { transactionStores, type LoteriaDatabase } from "./schema";
import { withTransaction } from "./transactions";

export function listRounds(database: LoteriaDatabase) {
  return withTransaction(database, transactionStores.roundHistory, "readonly", async (transaction) => {
    const records = await transaction.objectStore("rounds").index("finishedAt").getAll();
    return records.reverse();
  });
}

export function readFinishedRound(database: LoteriaDatabase, number: number) {
  return withTransaction(database, transactionStores.roundHistory, "readonly",
    (transaction) => transaction.objectStore("rounds").get(number));
}

export function captureRoundNumbers(database: LoteriaDatabase, number?: number): Promise<number[]> {
  return withTransaction(database, transactionStores.roundHistory, "readonly", async (transaction) => {
    const store = transaction.objectStore("rounds");
    if (number === undefined) return store.getAllKeys();
    const key = await store.getKey(number);
    return key === undefined ? [] : [key];
  });
}

export function deleteRounds(database: LoteriaDatabase, captured: readonly number[]): Promise<void> {
  const ids = [...new Set(captured)];
  if (!ids.every(isTableId)) throw new RangeError("Invalid round number");
  return withTransaction(database, transactionStores.roundHistory, "readwrite", async (transaction) => {
    const store = transaction.objectStore("rounds");
    await Promise.all(ids.map((number) => store.delete(number)));
  });
}
