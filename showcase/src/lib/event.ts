// The form's shape, and how it becomes the planner's input. The planning,
// scoring, and optimality rules all live in ../web/src and are not repeated here.
import { z } from "zod";
import { makeGroup, makeHost, tagOverlapScore } from "@solver/models";
import { type EventPlan, planEvent } from "@solver/planning";
import type { Rule } from "@solver/sheets";
import type { HighsLike } from "@solver/solver";

export const MAX_TABLES = 30;
export const MAX_ROUNDS = 8;
export const TIME_LIMIT_S = 10;

export const splitTags = (text: string) => text.split(/[,;\n]/).map((t) => t.trim()).filter(Boolean);

const row = z.object({
  id: z.string(),
  name: z.string().trim().min(1, "Add a name").max(80, "Keep names under 80 characters"),
  tags: z.string().max(500, "Keep the list under 500 characters"),
});

const uniqueNames = (rows: { name: string }[], ctx: z.RefinementCtx) => {
  const seen = new Set<string>();
  rows.forEach((r, i) => {
    const k = r.name.trim().toLowerCase();
    if (k && seen.has(k)) ctx.addIssue({ code: "custom", path: [i, "name"], message: "This name is used twice" });
    seen.add(k);
  });
};

export const eventSchema = z.object({
  title: z.string().trim().min(1, "Name the event").max(80, "Keep the title under 80 characters"),
  rounds: z.number().int().min(1).max(MAX_ROUNDS),
  hosts: z.array(row).min(2, "Add at least two hosts").max(MAX_TABLES).superRefine(uniqueNames),
  fams: z.array(row).min(2, "Add at least two fams").max(MAX_TABLES).superRefine(uniqueNames),
  rules: z.array(z.object({
    kind: z.enum(["must", "never"]),
    hostId: z.string(),
    famId: z.string(),
  })),
}).superRefine((v, ctx) => {
  const most = roundLimit(v.hosts.length, v.fams.length);
  if (v.rounds > most) ctx.addIssue({ code: "custom", path: ["rounds"], message: `These tables allow at most ${most} rounds without a repeat` });
});

/** A form someone is still filling in: the right shape, with nothing required yet. */
const draftRow = z.object({ id: z.string(), name: z.string(), tags: z.string() });
export const draftSchema = z.object({
  title: z.string(), rounds: z.number().int().min(1).max(MAX_ROUNDS),
  hosts: z.array(draftRow).min(2).max(MAX_TABLES), fams: z.array(draftRow).min(2).max(MAX_TABLES),
  rules: eventSchema.shape.rules,
});

export type EventForm = z.infer<typeof eventSchema>;

/** The most rounds the no-repeat rule allows, capped at what the form offers. */
export const roundLimit = (hosts: number, fams: number) => Math.max(1, Math.min(MAX_ROUNDS, Math.max(hosts, fams)));

export function toInputs(form: EventForm) {
  const hosts = form.hosts.map((h) => makeHost(h.id, h.name.trim(), h.name.trim(), splitTags(h.tags)));
  const fams = form.fams.map((f, i) => makeGroup(f.id, f.name.trim(), splitTags(f.tags), { tableNumber: i + 1 }));
  const rules: Rule[] = form.rules.map((r) => ({ ...r, rounds: [] }));
  return { hosts, fams, rules };
}

export function solveForm(highs: HighsLike, form: EventForm): EventPlan {
  const { hosts, fams, rules } = toInputs(form);
  return planEvent(highs, hosts, fams, form.rounds, { rules, timeLimitS: TIME_LIMIT_S });
}

/**
 * The "before" for an event with no hand-built plan: seat hosts in list order,
 * then everyone moves one table over each round. It never repeats a pair, and
 * it ignores interests and pairing rules.
 */
export function simpleRotation(plan: EventPlan): EventPlan {
  const n = Math.max(plan.hosts.length, plan.fams.length);
  const assignments: EventPlan["assignments"] = [];
  for (let round = 1; round <= plan.rounds; round++) {
    plan.fams.forEach((fam, fi) => {
      const host = plan.hosts[(fi - (round - 1) + n) % n];
      if (host) assignments.push({ round, hostId: host.hostId, groupId: fam.groupId, score: tagOverlapScore(host, fam) });
    });
  }
  return planFrom(plan, assignments);
}

/** A plan with the same people and different seats, with no claim that it is optimal. */
export function planFrom(base: Pick<EventPlan, "hosts" | "fams" | "rounds">, assignments: EventPlan["assignments"]): EventPlan {
  const rounds = Array.from({ length: base.rounds }, (_, k) => k + 1);
  const gaps = (key: "hostId" | "groupId", ids: string[]) => Object.fromEntries(
    ids.map((id) => [id, rounds.filter((r) => !assignments.some((a) => a.round === r && a[key] === id))] as const).filter(([, rs]) => rs.length),
  );
  return {
    hosts: base.hosts, fams: base.fams, rounds: base.rounds, assignments,
    freeRounds: gaps("groupId", base.fams.map((f) => f.groupId)),
    hostBreaks: gaps("hostId", base.hosts.map((h) => h.hostId)),
    totalScore: assignments.reduce((s, a) => s + a.score, 0),
    objectiveBound: null, runtimeS: 0, warnings: [], rules: [], hostAway: {}, hostLimits: {}, famAway: {},
    lockedRounds: [], objectiveValue: null, keptSlots: null,
  };
}

export const famTotal = (p: EventPlan, famId: string) => p.assignments.filter((a) => a.groupId === famId).reduce((s, a) => s + a.score, 0);

export function median(values: number[]): number {
  const v = [...values].sort((a, b) => a - b), m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
