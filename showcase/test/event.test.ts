import highsLoader from "highs";
import { beforeAll, describe, expect, it } from "vitest";
import { provenOptimal, zeroSlots } from "@solver/planning";
import type { HighsLike } from "@solver/solver";
import { type EventForm, draftSchema, eventSchema, simpleRotation, solveForm } from "../src/lib/event";
import { closeWords, oneSpelling, otherWarnings, roundsHint, rowMisses, sharesAWord, unmatched, weakSpots } from "../src/lib/checks";
import { isCurrent, loadEvent, saveEvent, solveEvent } from "@solver/event";
import { toPlannerEvent } from "../src/lib/handoff";
import { readList } from "../src/lib/paste";
import site from "../../docs/site-data.json";
import { blankForm, exampleForm, handPlan, meta, optimalPlan } from "../src/lib/example";

let highs: HighsLike;
beforeAll(async () => { highs = (await highsLoader()) as unknown as HighsLike; });

const sized = (h: number, f: number, rounds: number): EventForm => ({
  title: "t", rounds, rules: [],
  hosts: Array.from({ length: h }, (_, i) => ({ id: `h${i}`, name: `Host ${i}`, tags: `a${i % 3}, b${i % 4}` })),
  fams: Array.from({ length: f }, (_, i) => ({ id: `f${i}`, name: `Fam ${i}`, tags: `a${i % 4}, b${i % 3}` })),
});

const noRepeats = (p: { assignments: { hostId: string; groupId: string; round: number }[] }) => {
  const uniq = (k: string[]) => new Set(k).size === k.length;
  return uniq(p.assignments.map((a) => `${a.hostId}|${a.groupId}`)) && uniq(p.assignments.map((a) => `${a.hostId}|${a.round}`))
    && uniq(p.assignments.map((a) => `${a.groupId}|${a.round}`));
};

describe("the form solves to the published result", () => {
  it("reaches the Python solver's score on the example, with proof", () => {
    const plan = solveForm(highs, exampleForm);
    expect(plan.totalScore).toBe(meta.total_score);
    expect(provenOptimal(plan)).toBe(true);
    expect(noRepeats(plan)).toBe(true);
  });
  it("shows the exported plans with the exported totals", () => {
    expect([handPlan.totalScore, zeroSlots(handPlan).length]).toEqual([meta.hand_total, meta.hand_zeros]);
    expect([optimalPlan.totalScore, zeroSlots(optimalPlan).length]).toEqual([meta.total_score, meta.solver_zeros]);
    expect(provenOptimal(handPlan)).toBe(false);
  });
  it("applies pairing rules, and names the rules that clash", () => {
    const [h, f] = [exampleForm.hosts[0].id, exampleForm.fams[0].id];
    const must = solveForm(highs, { ...exampleForm, rules: [{ kind: "must", hostId: h, famId: f }] });
    expect(must.assignments.some((a) => a.hostId === h && a.groupId === f)).toBe(true);
    expect(() => solveForm(highs, { ...exampleForm, rules: [{ kind: "must", hostId: h, famId: f }, { kind: "never", hostId: h, famId: f }] })).toThrow();
  });
});

describe("more rounds of the example", () => {
  // With equal counts and no rules, any set of pairs that uses every host and
  // fam R times splits into R rounds (Konig's edge coloring theorem). So the
  // best score is also the optimum of a small linear program with no rounds in
  // it, whose corner solutions are whole numbers. It shares no code with the
  // planner's model, so agreeing with it checks the proof independently.
  const linearOptimum = (rounds: number) => {
    const pairs = exampleForm.hosts.flatMap((h) => exampleForm.fams.map((f) => ({ h: h.id, f: f.id, s: (site.scores as Record<string, Record<string, number>>)[h.id][f.id] })));
    const v = (p: { h: string; f: string }) => `y_${p.h}_${p.f}`;
    const sum = (rows: typeof pairs) => rows.map((p) => `+ ${v(p)}`).join(" ");
    const lp = ["Maximize", ` obj: ${pairs.map((p) => `+ ${p.s} ${v(p)}`).join(" ")}`, "Subject To",
      ...exampleForm.hosts.map((h) => ` ${h.id}: ${sum(pairs.filter((p) => p.h === h.id))} = ${rounds}`),
      ...exampleForm.fams.map((f) => ` ${f.id}: ${sum(pairs.filter((p) => p.f === f.id))} = ${rounds}`),
      "Bounds", ...pairs.map((p) => ` 0 <= ${v(p)} <= 1`), "End", ""].join("\n");
    return Math.round(highs.solve(lp, { output_flag: false }).ObjectiveValue);
  };
  it.each([1, 2, 3, 4, 5, 8, 10])("%i rounds: proven, valid, and equal to the linear program", (rounds) => {
    const plan = solveForm(highs, { ...exampleForm, rounds });
    expect(provenOptimal(plan)).toBe(true);
    expect(noRepeats(plan)).toBe(true);
    expect(plan.assignments).toHaveLength(10 * rounds);
    expect(plan.totalScore).toBe(linearOptimum(rounds));
  });
});

describe("the simple rotation used as a baseline", () => {
  it.each([[5, 5, 5], [6, 4, 3], [4, 6, 3]])("is valid and never beats the solver for %i hosts, %i fams, %i rounds", (h, f, r) => {
    const plan = solveForm(highs, sized(h, f, r));
    const simple = simpleRotation(plan);
    expect(noRepeats(simple)).toBe(true);
    expect(simple.assignments).toHaveLength(Math.min(h, f) * r);
    if (h === f) expect(simple.totalScore).toBeLessThanOrEqual(plan.totalScore);
  });
});

describe("form checks", () => {
  it("accepts the example", () => expect(eventSchema.safeParse(exampleForm).success).toBe(true));
  it("refuses blank names, repeated names, and too many rounds", () => {
    const paths = (v: EventForm) => eventSchema.safeParse(v).error?.issues.map((i) => i.path.join(".")) ?? [];
    const s = sized(3, 3, 3);
    expect(paths({ ...s, hosts: [{ ...s.hosts[0], name: " " }, ...s.hosts.slice(1)] })).toContain("hosts.0.name");
    expect(paths({ ...s, fams: [s.fams[0], { ...s.fams[1], name: "fam 0" }, s.fams[2]] })).toContain("fams.1.name");
    expect(paths({ ...s, rounds: 4 })).toContain("rounds");
  });
  it("saves an unfinished form, and refuses a broken one", () => {
    expect(draftSchema.safeParse(blankForm).data).toEqual(blankForm);
    expect(JSON.stringify(draftSchema.parse(exampleForm))).toBe(JSON.stringify(exampleForm));
    expect(draftSchema.safeParse({ hosts: 7 }).success).toBe(false);
  });
});

describe("a pasted list", () => {
  it("reads spreadsheet columns, skips the header, and drops email addresses", () => {
    expect(readList("Name\tFields\tEmail\nLaw\tlaw; policy\tx@example.com\n\nArt\tfilm")).toEqual([{ name: "Law", tags: "law, policy" }, { name: "Art", tags: "film" }]);
  });
  it("reads a name, then a colon or a comma, then words", () => {
    expect(readList("Pharmacy: healthcare, pharmd\nLaw, policy, writing\nArt\n")).toEqual([
      { name: "Pharmacy", tags: "healthcare, pharmd" }, { name: "Law", tags: "policy, writing" }, { name: "Art", tags: "" }]);
  });
});

describe("what the page says about the lists and the plan", () => {
  const all = (rows: EventForm["hosts"], tags: string) => rows.map((r) => ({ ...r, tags }));
  it("notices when no word is shared, and which spellings are close", () => {
    expect(sharesAWord(exampleForm)).toBe(true);
    expect(closeWords(exampleForm)).toEqual([]);
    const typo = { ...exampleForm, hosts: all(exampleForm.hosts, "premed") };
    expect(sharesAWord(typo)).toBe(false);
    expect(closeWords(typo)).toEqual([{ spellings: ["pre-med", "premed"], suggestion: "premed" }]);
    expect(rowMisses(typo, closeWords(typo), "hosts", 0)).toEqual([{ word: "premed", other: "pre-med", count: 4, spellings: ["pre-med", "premed"] }]);
    expect(unmatched(typo).hosts).toHaveLength(10);
    expect(sharesAWord(oneSpelling(typo, closeWords(typo)[0]))).toBe(true);
  });
  it("calls the round limit a repeat limit only when it is one", () => {
    expect(roundsHint(10, 10)).toBe("This page plans up to 8 rounds.");
    expect(roundsHint(8, 8)).toContain("Up to 8 with these tables");
    expect(roundsHint(3, 2)).toContain("Up to 3 with these tables");
  });
  it("names the one weak fam in the example, without settings this page lacks", () => {
    const plan = solveForm(highs, exampleForm);
    expect(weakSpots(plan).map((w) => w.facts)).toEqual(["Public Affairs & Communications scores 8 over the night. The median fam scores 35.5. Only Admissions & Higher Ed shares an interest with them."]);
    expect(plan.warnings.join()).toContain("No fam gets more than one weak round");
    expect(otherWarnings(plan)).toEqual([]);
  });
  it("keeps the planner's other warnings", () => {
    const plan = solveForm(highs, sized(12, 3, 2));
    expect(otherWarnings(plan).join()).toContain("no table in any round");
  });
});

describe("the dinner handed to the planner", () => {
  it("loads there with its plan up to date, and solves to the same score", () => {
    const form: EventForm = { ...exampleForm, rules: [
      { kind: "must", hostId: exampleForm.hosts[1].id, famId: exampleForm.fams[0].id },
      { kind: "never", hostId: exampleForm.hosts[2].id, famId: exampleForm.fams[3].id }] };
    const plan = solveForm(highs, form);
    const event = loadEvent(saveEvent(toPlannerEvent({ form, plan })));
    expect(isCurrent(event)).toBe(true);
    expect(event.plan?.assignments).toEqual(plan.assignments);
    event.plan = null;
    expect(solveEvent(highs, event).totalScore).toBe(plan.totalScore);
    expect(event.plan!.rules).toHaveLength(2);
    // The planner would count "Therapy & Rehab" as two alumni. A visitor's own pair stays a pair.
    expect(event.hosts.filter((h) => h.table_label.includes("&"))).toEqual([]);
    const pair = { ...form, hosts: [{ ...form.hosts[0], name: "Ann Lee & Bo Kim" }, ...form.hosts.slice(1)] };
    expect(toPlannerEvent({ form: pair, plan }).hosts[0].table_label).toBe("Ann Lee & Bo Kim");
  });
});
