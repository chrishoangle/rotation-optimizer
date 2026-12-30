// Runs HiGHS off the main thread, so the page stays responsive and a long
// solve can be stopped by ending the worker.
import highsLoader from "highs";
import type { HighsLike } from "@solver/solver";
import { InfeasibleProblemError } from "@solver/planning";
import { type EventForm, solveForm } from "../lib/event";

export type SolveReply = { ok: true; plan: ReturnType<typeof solveForm> } | { ok: false; message: string };

self.onmessage = async (e: MessageEvent<EventForm>) => {
  let reply: SolveReply;
  try {
    const highs = (await highsLoader({ locateFile: (f: string) => new URL(f, self.location.href).href })) as unknown as HighsLike;
    reply = { ok: true, plan: solveForm(highs, e.data) };
  } catch (err) {
    reply = {
      ok: false,
      message: err instanceof InfeasibleProblemError ? err.message : "The solver stopped unexpectedly. Reload the page and try again.",
    };
  }
  self.postMessage(reply);
};
