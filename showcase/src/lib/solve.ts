import type { EventPlan } from "@solver/planning";
import type { SolveReply } from "../worker/solver.worker";
import type { EventForm } from "./event";

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Starts a solve in its own worker. `cancel` ends it at once. */
export function startSolve(form: EventForm): { done: Promise<EventPlan>; cancel: () => void } {
  const worker = new Worker(`${BASE_PATH}/solver.worker.js`, { type: "module" });
  const done = new Promise<EventPlan>((resolve, reject) => {
    worker.onmessage = (e: MessageEvent<SolveReply>) => {
      worker.terminate();
      if (e.data.ok) resolve(e.data.plan);
      else reject(new Error(e.data.message));
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new Error("The solver could not load. Check your connection and try again."));
    };
  });
  worker.postMessage(form);
  return { done, cancel: () => worker.terminate() };
}
