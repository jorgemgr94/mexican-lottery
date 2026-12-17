import type { SimulationReply } from "./messages";
import { makeSimulationWorker } from "./simulationRunner";

const worker = self as unknown as {
  postMessage: (reply: SimulationReply) => void;
  onmessage: (event: MessageEvent<unknown>) => void;
};
const run = makeSimulationWorker((reply) => worker.postMessage(reply));
worker.onmessage = (event) => run(event.data);
