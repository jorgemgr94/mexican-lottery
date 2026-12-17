import { expect, test, vi } from "vitest";
import { openSimulationSession } from "@/workers/simulationClient";
import { makeSimulationWorker } from "@/workers/simulationRunner";
import type { SimulationReply, StartSimulation } from "@/workers/messages";
import { comparison } from "../fixtures/loteria";

const request: StartSimulation = {
  type: "start", runId: "run-1", settings: { mode: "fixed", rounds: 3, groupSize: 3 },
  eligibleTables: comparison.tables.map(({ id, cells }) => ({ id, cells: [...cells] })),
};

test("validates worker inputs, throttles progress and emits exactly one terminal reply", () => {
  const events: { at: number; reply: SimulationReply }[] = [];
  let at = 0;
  const run = makeSimulationWorker((reply) => events.push({ at, reply }), {
    now: () => (at += 100),
    regularDeck: (index) => comparison.rounds[index % 3].regular,
    tiebreakDeck: (index) => comparison.rounds[index % 3].tiebreak,
  });
  run({ ...request, settings: { ...request.settings, rounds: 0 } });
  expect(events.pop()?.reply).toEqual({ type: "error", runId: "run-1", code: "INVALID_SETTINGS" });
  run({ ...request, eligibleTables: [...request.eligibleTables.slice(0, 2), null] });
  expect(events.pop()?.reply).toEqual({ type: "error", runId: "run-1", code: "INVALID_TABLES" });
  run({ ...request, settings: { ...request.settings, rounds: 12 } });
  const progress = events.filter(({ reply }) => reply.type === "progress");
  expect(progress.length).toBeGreaterThan(1);
  for (const [index, event] of progress.entries()) {
    expect(event.reply).toMatchObject({ runId: "run-1", total: 12 });
    if (index) expect(event.at - progress[index - 1].at).toBeGreaterThanOrEqual(250);
  }
  expect(events.filter(({ reply }) => reply.type !== "progress")).toHaveLength(1);
  expect(events.at(-1)?.reply).toMatchObject({
    type: "complete", runId: "run-1",
    completionCounts: { one: 4, two: 4, threeOrMore: 4 },
  });
});

test("ignores stale replies and cleans up on terminal, interruption and cancellation", () => {
  const listener = vi.fn();
  const worker: Pick<Worker, "onmessage" | "onerror" | "onmessageerror" | "postMessage" | "terminate"> = {
    postMessage: vi.fn(), terminate: vi.fn(), onmessage: null, onerror: null, onmessageerror: null,
  };
  const cancel = openSimulationSession(worker, request, listener);
  const receive = worker.onmessage!.bind(worker as Worker);
  receive(new MessageEvent("message", { data: { type: "progress", runId: "obsolete", completed: 1, total: 3 } }));
  receive(new MessageEvent("message", { data: { type: "progress", runId: "run-1", completed: 1, total: 3 } }));
  receive(new MessageEvent("message", { data: { type: "error", runId: "run-1", code: "RUN_FAILED" } }));
  receive(new MessageEvent("message", { data: { type: "progress", runId: "run-1", completed: 2, total: 3 } }));
  cancel();
  expect(listener).toHaveBeenCalledTimes(2);
  expect(worker.terminate).toHaveBeenCalledOnce();
  expect(worker.onmessage).toBeNull();

  openSimulationSession(worker, { ...request, runId: "retry" }, listener);
  worker.onerror?.call(worker as Worker, new Event("error") as ErrorEvent);
  expect(listener).toHaveBeenLastCalledWith({ type: "error", runId: "retry", code: "RUN_FAILED" });
  const stopRetry = openSimulationSession(worker, request, listener);
  stopRetry();
  expect(worker.terminate).toHaveBeenCalledTimes(3);
  expect(worker.onmessage).toBeNull();
});
