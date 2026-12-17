import type { SimulationSummary } from "@/domain/simulate";
import type { SimulationConfig } from "@/domain/simulationSettings";

export type StartSimulation = SimulationConfig & { type: "start"; runId: string };
export type SimulationError = "INVALID_SETTINGS" | "INVALID_TABLES" | "RUN_FAILED";
export type SimulationReply =
  | { type: "progress"; runId: string; completed: number; total: number }
  | ({ type: "complete"; runId: string } & SimulationSummary)
  | { type: "error"; runId: string; code: SimulationError };
