// What to tell a visitor about their lists and their plan. The planner's own
// warnings mention settings this page does not have, so the page words its own.
import { type NearMiss, nearMisses } from "@solver/event";
import { pairKey, scoreMatrix } from "@solver/models";
import type { EventPlan } from "@solver/planning";
import { type EventForm, MAX_ROUNDS, famTotal, median, roundLimit, splitTags, toInputs } from "./event";

export type { NearMiss };

/** False when every possible pairing scores 0, so no plan can be better than another. */
export function sharesAWord(form: EventForm): boolean {
  const { hosts, fams } = toInputs(form);
  return [...scoreMatrix(hosts, fams).values()].some((s) => s > 0);
}

/** Words that look the same but are spelled two ways, one on each side: "premed" and "pre-med". */
export const closeWords = (form: EventForm): NearMiss[] =>
  nearMisses(form.hosts.map((h) => ({ tags: splitTags(h.tags).join(";") })), form.fams.map((f) => ({ interests: splitTags(f.tags).join(";") })));

export function roundsHint(hosts: number, fams: number): string {
  const most = roundLimit(hosts, fams);
  return most < Math.max(hosts, fams) ? `This page plans up to ${MAX_ROUNDS} rounds.` : `Up to ${most} with these tables, so that no pair meets twice.`;
}

export const listWords = (w: string[], joiner = "and") => (w.length < 2 ? w.join("") : `${w.slice(0, -1).join(", ")} ${joiner} ${w[w.length - 1]}`);

export interface WeakSpot { fam: string; facts: string; advice: string }

/** Fams whose night scores under 40% of the median fam, or 0, and what could change that. Worst first. */
export function weakSpots(plan: EventPlan): WeakSpot[] {
  const scores = scoreMatrix(plan.hosts, plan.fams);
  const mid = median(plan.fams.map((f) => famTotal(plan, f.groupId)));
  const listed = new Set(plan.hosts.flatMap((h) => h.tags));
  return plan.fams
    .map((f) => ({ f, total: famTotal(plan, f.groupId) }))
    .filter(({ total }) => total === 0 || total < 0.4 * mid)
    .sort((a, b) => a.total - b.total)
    .map(({ f, total }) => {
      const match = plan.hosts.filter((h) => (scores.get(pairKey(h.hostId, f.groupId)) ?? 0) > 0).map((h) => h.name);
      const missing = f.interests.filter((t) => !listed.has(t)).slice(0, 2);
      const who = !f.interests.length ? "It lists no interests." : !match.length ? "No host shares an interest with them."
        : match.length === 1 ? `Only ${match[0]} shares an interest with them.` : match.length < 4 ? `Only ${listWords(match)} share an interest with them.`
          : `${match.length} hosts share an interest with them.`;
      return {
        fam: f.name,
        facts: `${f.name} scores ${total} over the night. The median fam scores ${mid}. ${who}`,
        advice: !f.interests.length ? "Add what these students want to hear about."
          : missing.length ? `Adding ${listWords(missing, "or")} to a host who knows the subject could help.` : "A must meet rule can give them a better match.",
      };
    });
}

/** The planner's other warnings. Word lists, weak fams, and the time limit are shown in their own places. */
export function otherWarnings(plan: EventPlan): string[] {
  const weak = new Set(weakSpots(plan).map((w) => w.fam));
  return plan.warnings
    .filter((w) => !/^(Host tags that no fam lists|Fam interests that no host lists|No host shares any tag with|The solver stopped at)/.test(w))
    .map((w) => w.replace(/^Fairness check: /, "").replace(/,? or turn on "No fam gets more than one weak round"/, ""))
    .filter((w) => ![...weak].some((f) => w.startsWith(`${f} scores `) || w.startsWith(`${f} gets `)));
}
