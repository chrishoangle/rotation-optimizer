"use client";

// The visitor's event, kept in this browser: the form as they type it, and the
// last plan solved from it. Nothing is sent anywhere.
import { useSyncExternalStore } from "react";
import type { EventPlan } from "@solver/planning";
import { type EventForm, draftSchema } from "./event";
import { DRAFT_KEY, SOLVED_KEY } from "./keys";

export interface Solved { form: EventForm; plan: EventPlan }

const listeners = new Set<() => void>();
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** One saved value. `check` turns whatever was stored into a value, or null when it is not one. */
function slot<T>(key: string, check: (v: unknown) => T | null) {
  let current: T | null | undefined;
  return {
    read(): T | null {
      if (current !== undefined) return current;
      try {
        current = check(JSON.parse(localStorage.getItem(key) ?? "null"));
      } catch {
        current = null;
      }
      return current;
    },
    save(v: T | null): void {
      current = v;
      try {
        if (v) localStorage.setItem(key, JSON.stringify(v));
        else localStorage.removeItem(key);
      } catch {
        // Storage can be off or full. The value still holds until the page reloads.
      }
    },
  };
}

const asForm = (v: unknown) => draftSchema.safeParse(v).data ?? null;
const solved = slot<Solved>(SOLVED_KEY, (v) => {
  const s = v as Solved | null;
  return asForm(s?.form) && Array.isArray(s?.plan?.assignments) ? s : null;
});
const draft = slot<EventForm>(DRAFT_KEY, asForm);

export function saveSolved(v: Solved): void {
  solved.save(v);
  listeners.forEach((l) => l());
}
/** Saved on every change, so it does not redraw the pages that read the plan. */
export const saveDraft = draft.save;
export const readDraft = draft.read;

/** null means no solved event yet; undefined means the page has not hydrated. */
export const useSolved = (): Solved | null | undefined => useSyncExternalStore<Solved | null | undefined>(subscribe, solved.read, () => undefined);
export const useHydrated = (): boolean => useSyncExternalStore(subscribe, () => true, () => false);
