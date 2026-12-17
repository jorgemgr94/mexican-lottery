import type { SimulationReply, StartSimulation } from "./messages";

export function openSimulationSession(
  worker: Pick<Worker, "onmessage" | "onerror" | "onmessageerror" | "postMessage" | "terminate">,
  request: StartSimulation,
  receive: (reply: SimulationReply) => void,
): () => void {
  let active = true;
  let completed = 0;

  function stop() {
    if (!active) return;
    active = false;
    worker.onmessage = null;
    worker.onerror = null;
    worker.onmessageerror = null;
    worker.terminate();
  }

  function interrupted(event?: Event) {
    event?.preventDefault();
    if (!active) return;
    stop();
    receive({ type: "error", runId: request.runId, code: "RUN_FAILED" });
  }

  worker.onmessage = (event: MessageEvent<SimulationReply>) => {
    const reply = event.data;
    if (!active || reply?.runId !== request.runId) return;
    if (reply.type === "progress") {
      if (!Number.isInteger(reply.completed) || reply.completed <= completed
        || reply.completed >= request.settings.rounds || reply.total !== request.settings.rounds) return;
      completed = reply.completed;
    } else if (reply.type === "complete" || reply.type === "error") {
      stop();
    } else return;
    receive(reply);
  };
  worker.onerror = interrupted;
  worker.onmessageerror = interrupted;
  try {
    worker.postMessage(request);
  } catch {
    interrupted();
  }
  return stop;
}
