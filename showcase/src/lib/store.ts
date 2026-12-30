"use client";

// The visitor's last solved event. It stays in this browser tab.
import { useSyncExternalStore } from "react";
import type { EventPlan } from "@solver/planning";
import type { EventForm } from "./event";

export interface Solved { form: EventForm; plan: EventPlan }

const KEY = "rotation-showcase-v1";
let current: Solved | null | undefined;
const listeners = new Set<() => void>();

function read(): Solved | null {
  if (current !== undefined) return current;
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Solved | null;
    current = v?.form?.hosts && v?.plan?.assignments ? v : null;
  } catch {
    current = null;
  }
  return current;
}

export function saveSolved(v: Solved | null): void {
  current = v;
  try {
    if (v) sessionStorage.setItem(KEY, JSON.stringify(v));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Storage can be off or full. The result still shows until the tab reloads.
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** null means no solved event yet; undefined means the page has not hydrated. */
export const useSolved = (): Solved | null | undefined => useSyncExternalStore<Solved | null | undefined>(subscribe, read, () => undefined);
