import { transactionStores, type LoteriaDatabase, type SimulationRecord } from "./schema";
import { withTransaction } from "./transactions";

export function saveSimulation(database: LoteriaDatabase, comparison: SimulationRecord): Promise<SimulationRecord> {
  const { id, savedAt, settings, eligibleTables, completionCounts, regularDraws, tableTotals, pairTotals } = comparison;
  const summary = { id, savedAt, settings, eligibleTables, completionCounts, regularDraws, tableTotals, pairTotals };
  return withTransaction(database, transactionStores.simulationHistory, "readwrite", async (transaction) => {
    const store = transaction.objectStore("simulations");
    const existing = await store.get(id);
    if (existing) return existing;
    await store.add(summary);
    return summary;
  });
}

export function listSimulations(database: LoteriaDatabase) {
  return withTransaction(database, transactionStores.simulationHistory, "readonly", async (transaction) => {
    const records = await transaction.objectStore("simulations").index("savedAt").getAll();
    return records.reverse();
  });
}

export function captureSimulationIds(database: LoteriaDatabase, id?: string): Promise<string[]> {
  return withTransaction(database, transactionStores.simulationHistory, "readonly", async (transaction) => {
    const store = transaction.objectStore("simulations");
    if (id === undefined) return store.getAllKeys();
    const existing = await store.getKey(id);
    return existing === undefined ? [] : [existing];
  });
}

export function deleteSimulations(database: LoteriaDatabase, captured: readonly string[]): Promise<void> {
  return withTransaction(database, transactionStores.simulationHistory, "readwrite", async (transaction) => {
    const store = transaction.objectStore("simulations");
    await Promise.all([...new Set(captured)].map((id) => store.delete(id)));
  });
}
