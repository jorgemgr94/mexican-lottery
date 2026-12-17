import { runSimulation } from "@/domain/simulate";
import { makeSimulationConfig } from "@/domain/simulationSettings";
import type { SimulationReply, StartSimulation } from "./messages";

export function makeSimulationWorker(
  send: (reply: SimulationReply) => void,
  options: Pick<NonNullable<Parameters<typeof runSimulation>[1]>, "regularDeck" | "tiebreakDeck"> & {
    now?: () => number;
  } = {},
) {
  const now = options.now ?? (() => performance.now());

  return (raw: unknown) => {
    const request = raw as Partial<StartSimulation> | null;
    const runId = typeof request?.runId === "string" ? request.runId : "";
    if (request?.type !== "start" || !runId) {
      send({ type: "error", runId, code: "INVALID_SETTINGS" });
      return;
    }
    const config = makeSimulationConfig(request.settings, request.eligibleTables);
    if (!config.ok) {
      send({ type: "error", runId, code: config.code });
      return;
    }

    let last = now();
    const total = config.value.settings.rounds;
    try {
      const summary = runSimulation(config.value, {
        regularDeck: options.regularDeck,
        tiebreakDeck: options.tiebreakDeck,
        onProgress(completed) {
          const at = now();
          if (completed < total && at - last >= 250) {
            send({ type: "progress", runId, completed, total });
            last = at;
          }
        },
      });
      send({ type: "complete", runId, ...summary });
    } catch {
      send({ type: "error", runId, code: "RUN_FAILED" });
    }
  };
}
