"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { validateSummary } from "@/domain/simulate";
import type { SimulationConfig } from "@/domain/simulationSettings";
import type { LoteriaDatabase, SimulationRecord } from "@/storage/schema";
import { saveSimulation } from "@/storage/simulations";
import { openSimulationSession } from "@/workers/simulationClient";
import type { SimulationError } from "@/workers/messages";
import type { Comparison } from "./Results";

type State =
  | { phase: "setup"; error?: SimulationError }
  | { phase: "running"; completed: number; total: number }
  | { phase: "result"; comparison: Comparison; saved: boolean; saving?: boolean; saveFailed?: boolean };

export function useSimulation(database: LoteriaDatabase | null) {
  const [state, setState] = useState<State>({ phase: "setup" });
  const running = useRef<{ stop: () => void }>(null);
  const saveRequest = useRef<SimulationRecord>(null);
  const saving = useRef(false);

  useEffect(() => () => running.current?.stop(), []);

  const discard = useCallback(() => {
    if (saving.current) return;
    running.current?.stop();
    running.current = null;
    saveRequest.current = null;
    setState({ phase: "setup" });
  }, []);

  function start(config: SimulationConfig) {
    if (running.current || saving.current) return;
    const job = { stop: () => {} };
    running.current = job;
    saveRequest.current = null;
    setState({ phase: "running", completed: 0, total: config.settings.rounds });

    try {
      const runId = crypto.randomUUID();
      const worker = new Worker(new URL("../../workers/simulation.worker.ts", import.meta.url), { type: "module" });
      job.stop = openSimulationSession(worker, { type: "start", runId, ...config }, (reply) => {
        if (running.current !== job) return;
        if (reply.type === "progress") {
          setState({ phase: "running", completed: reply.completed, total: reply.total });
          return;
        }

        running.current = null;
        if (reply.type === "error") {
          setState({ phase: "setup", error: reply.code });
          return;
        }

        try {
          const { completionCounts, regularDraws, tableTotals, pairTotals } = reply;
          const result = { completionCounts, regularDraws, tableTotals, pairTotals };
          if (!validateSummary(config, result)) throw new Error("Invalid comparison totals");
          setState({ phase: "result", comparison: { id: runId, ...config, ...result }, saved: false });
        } catch {
          setState({ phase: "setup", error: "RUN_FAILED" });
        }
      });
    } catch {
      running.current = null;
      setState({ phase: "setup", error: "RUN_FAILED" });
    }
  }

  async function save() {
    if (!database || state.phase !== "result" || state.saved || saving.current) return;
    saving.current = true;
    const record = saveRequest.current ??= { ...state.comparison, savedAt: new Date().toISOString() };
    setState({ ...state, saving: true, saveFailed: false });
    try {
      await saveSimulation(database, record);
      setState({ ...state, saved: true, saving: false, saveFailed: false });
    } catch {
      setState({ ...state, saving: false, saveFailed: true });
    } finally {
      saving.current = false;
    }
  }

  return { state, start, discard, save };
}
