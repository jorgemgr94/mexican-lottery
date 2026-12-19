import type { DBSchema, IDBPDatabase, StoreNames } from "idb";
import type { Locale } from "@/i18n/format";

export const databaseName = "loteria";
export const databaseVersion = 1;
export const preferenceKey = "interface";
export const legacyStarterTablesKey = "starter-tables-v1";
export const starterTablesKey = "starter-tables-v2";
export const roundCounterKey = "round";
export const activeRoundKey = "current";

export type PreferenceRecord = { key: typeof preferenceKey; language: Locale };
export type CardRecord = { number: number; name?: string; picture?: Blob; updatedAt: string };
export type TableSnapshot = { id: number; cells: number[]; name?: string };
export type TableRecord = TableSnapshot & {
  setKey: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
};
export type CounterRecord = {
  key: typeof roundCounterKey | typeof starterTablesKey | typeof legacyStarterTablesKey;
  nextNumber: number;
};
export type ActiveRoundRecord = {
  key: typeof activeRoundKey;
  roundNumber: number;
  revision: number;
  startedAt: string;
  participants: TableSnapshot[];
  drawn: number[];
  remaining: number[];
};
export type RoundRecord = {
  roundNumber: number;
  startedAt: string;
  finishedAt: string;
  participants: TableSnapshot[];
  drawn: number[];
  finishers: number[];
  tiebreak: { tableId: number; cardNumber: number }[];
  winnerId: number;
};
export type SimulationRecord = {
  id: string;
  savedAt: string;
  settings: { mode: "fixed" | "random"; rounds: number; groupSize: number };
  eligibleTables: TableSnapshot[];
  completionCounts: { one: number; two: number; threeOrMore: number };
  regularDraws: { min: number; sum: number; max: number };
  tableTotals: { tableId: number; appearances: number; wins: number; ties: number }[];
  pairTotals: { lowerId: number; higherId: number; count: number }[];
};

export interface LoteriaSchema extends DBSchema {
  preferences: { key: typeof preferenceKey; value: PreferenceRecord };
  cards: { key: number; value: CardRecord };
  tables: { key: number; value: TableRecord; indexes: { setKey: string } };
  counters: {
    key: typeof roundCounterKey | typeof starterTablesKey | typeof legacyStarterTablesKey;
    value: CounterRecord;
  };
  active: { key: typeof activeRoundKey; value: ActiveRoundRecord };
  rounds: { key: number; value: RoundRecord; indexes: { finishedAt: string } };
  simulations: { key: string; value: SimulationRecord; indexes: { savedAt: string } };
}

export type LoteriaDatabase = IDBPDatabase<LoteriaSchema>;

export const transactionStores = {
  preferences: ["preferences"],
  cards: ["cards"],
  tables: ["tables"],
  startRound: ["tables", "active", "counters"],
  draw: ["active", "rounds"],
  cancelRound: ["active"],
  roundHistory: ["rounds"],
  simulationHistory: ["simulations"],
} as const satisfies Record<string, readonly StoreNames<LoteriaSchema>[]>;
