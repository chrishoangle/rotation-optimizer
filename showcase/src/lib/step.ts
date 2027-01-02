"use client";

// Which planning step is open. It lives in the address, so Back goes to the step before.
import { useSyncExternalStore } from "react";

export const STEPS = ["hosts", "fams", "night"] as const;
export type Step = (typeof STEPS)[number];

const subscribe = (l: () => void) => {
  const events = ["popstate", "hashchange", "step"];
  events.forEach((e) => window.addEventListener(e, l));
  return () => events.forEach((e) => window.removeEventListener(e, l));
};
const read = (): Step => STEPS.find((s) => `#${s}` === window.location.hash) ?? "hosts";

export const useStep = (): Step => useSyncExternalStore<Step>(subscribe, read, () => "hosts");

export function openStep(step: Step): void {
  if (read() === step) return;
  window.history.pushState(null, "", `#${step}`);
  window.dispatchEvent(new Event("step"));
}
