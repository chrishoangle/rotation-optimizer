"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { type EventPlan, zeroSlots } from "@solver/planning";
import { PageTitle } from "@/components/page-title";
import { Room } from "@/components/room";
import { Ticker } from "@/components/ticker";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { famTotal, simpleRotation } from "@/lib/event";
import { EXAMPLE_TITLE, handPlan, optimalPlan } from "@/lib/example";
import { useSolved } from "@/lib/store";

export function ComparePage() {
  const solved = useSolved();
  const [source, setSource] = useState<"mine" | "example" | null>(null);
  if (solved === undefined) return <div className="min-h-[70vh]" aria-busy="true" />;
  const mine = !!solved && source !== "example";
  const after = mine ? solved.plan : optimalPlan;
  const before = mine ? simpleRotation(solved.plan) : handPlan;
  return (
    <div>
      <PageTitle title="Before and after" actions={solved ? (
        <Tabs value={mine ? "mine" : "example"} onValueChange={(v) => setSource(v as "mine" | "example")}>
          <TabsList className="h-11!" aria-label="Which event to compare"><TabsTrigger value="mine" className="px-3">Your event</TabsTrigger><TabsTrigger value="example" className="px-3">{EXAMPLE_TITLE}</TabsTrigger></TabsList>
        </Tabs>
      ) : null}>
        <p>{mine
          ? `${solved.form.title}. Before is a simple rotation: hosts sit in list order, then everyone moves one table over. It ignores interests and your pairing rules.`
          : "Before is the rotation I built by hand and used on the night. After is the solver's, with the same hosts, fams, and rules."}</p>
      </PageTitle>
      <Comparison key={mine ? "mine" : "example"} before={before} after={after} />
    </div>
  );
}

function Comparison({ before, after }: { before: EventPlan; after: EventPlan }) {
  const gain = after.totalScore - before.totalScore;
  const pct = before.totalScore ? Math.round((gain / before.totalScore) * 100) : null;
  const slots = new Set(before.assignments.map((a) => `${a.round}|${a.groupId}|${a.hostId}`));
  const moved = after.assignments.filter((a) => !slots.has(`${a.round}|${a.groupId}|${a.hostId}`)).length;
  const unshared = (p: EventPlan) => { const n = zeroSlots(p).length; return `${n} pairing${n === 1 ? "" : "s"} without a shared interest`; };
  return (
    <>
      <dl className="grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-3" data-testid="totals">
        <Total label="Before" value={before.totalScore} note={unshared(before)} />
        <Total label="After" value={after.totalScore} note={unshared(after)} strong />
        <div className="bg-card p-6"><dt className="text-sm text-muted-foreground">Change</dt><dd><span className="mt-1 block text-5xl font-semibold tracking-tight tabular-nums">{signed(gain)}</span><span className="mt-2 block text-sm text-muted-foreground">{pct === null ? "" : `${signed(pct)}% match score, `}{moved} of {after.assignments.length} seats differ</span></dd></div>
      </dl>
      {gain < 0 ? <p className="mt-4 text-muted-foreground">The simple rotation scores higher here because the solver puts your rules and an even spread of empty rounds ahead of score.</p> : null}
      <Tabs defaultValue="difference" className="mt-10">
        <TabsList className="mb-5 h-11!" aria-label="What to show">
          <TabsTrigger value="difference" className="px-4">Difference</TabsTrigger>
          <TabsTrigger value="before" className="px-4">Before</TabsTrigger>
          <TabsTrigger value="after" className="px-4">After</TabsTrigger>
        </TabsList>
        <TabsContent value="difference"><Card><CardContent><Dumbbells before={before} after={after} /></CardContent></Card></TabsContent>
        <TabsContent value="before"><Room plan={before} /></TabsContent>
        <TabsContent value="after"><Room plan={after} /></TabsContent>
      </Tabs>
    </>
  );
}

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `\u2212${-n}` : "0");

function Total({ label, value, note, strong }: { label: string; value: number; note: string; strong?: boolean }) {
  return <div className="bg-card p-6"><dt className="text-sm text-muted-foreground">{label}</dt><dd><Ticker value={value} className={`mt-1 block text-5xl font-semibold ${strong ? "text-primary" : ""}`} /><span className="mt-2 block text-sm text-muted-foreground">{note}</span></dd></div>;
}

/** One row per fam: grey dot before, teal dot after, with the numbers beside them. */
function Dumbbells({ before, after }: { before: EventPlan; after: EventPlan }) {
  const rows = after.fams.map((f) => ({ id: f.groupId, name: f.name, was: famTotal(before, f.groupId), now: famTotal(after, f.groupId) }))
    .sort((a, b) => (b.now - b.was) - (a.now - a.was));
  const top = Math.max(1, ...rows.flatMap((r) => [r.was, r.now]));
  const at = (v: number) => (v / top) * 100;
  const down = rows.filter((r) => r.now < r.was).length;
  return (
    <div>
      <h2 className="text-lg font-semibold">Total score for each fam</h2>
      <p className="mt-1 max-w-[65ch] text-sm text-muted-foreground">{down ? `The solver raises the total for the whole room, so ${down} fam${down === 1 ? "" : "s"} score${down === 1 ? "s" : ""} lower than before.` : "No fam scores lower than before."}</p>
      <div className="mt-4 hidden gap-5 text-sm md:flex" aria-hidden><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-chart-2" />Before</span><span className="flex items-center gap-2"><i className="size-3 rounded-full bg-chart-1" />After</span></div>
      <table className="mt-4 w-full text-sm" data-testid="difference">
        <thead><tr className="text-left text-muted-foreground"><th scope="col" className="py-2 font-normal">Fam</th><th aria-hidden className="hidden w-1/2 md:table-cell" /><th scope="col" className="w-16 text-right font-normal">Before</th><th scope="col" className="w-14 text-right font-normal">After</th><th scope="col" className="w-18 text-right font-normal">Change</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id} className="border-t hover:bg-muted/50">
              <th scope="row" className="py-3 pr-4 text-left font-medium">{r.name}</th>
              <td aria-hidden className="hidden px-4 md:table-cell">
                <div className="relative h-4">
                  <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
                  <span className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-foreground/40" style={{ left: `${at(Math.min(r.was, r.now))}%`, width: `${Math.abs(at(r.now) - at(r.was))}%` }} />
                  <span className="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-chart-2 ring-2 ring-card" style={{ left: `${at(r.was)}%` }} />
                  <motion.span className="absolute top-1/2 size-3 -translate-1/2 rounded-full bg-chart-1 ring-2 ring-card" initial={{ left: `${at(r.was)}%` }} animate={{ left: `${at(r.now)}%` }} transition={{ delay: 0.2 + i * 0.04, duration: 0.5 }} />
                </div>
              </td>
              <td className="text-right tabular-nums">{r.was}</td><td className="text-right tabular-nums">{r.now}</td>
              <td className={`text-right font-semibold tabular-nums ${r.now < r.was ? "text-warn" : r.now > r.was ? "text-primary" : "text-muted-foreground"}`}>{signed(r.now - r.was)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
