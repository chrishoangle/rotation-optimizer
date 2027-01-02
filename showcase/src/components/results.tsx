"use client";

import Link from "next/link";
import { Check, TriangleAlert } from "lucide-react";
import { motion } from "motion/react";
import { type EventPlan, openSlots, provenOptimal, zeroSlots } from "@solver/planning";
import { FamTotals, ScoreMatrix } from "@/components/charts";
import { PageTitle } from "@/components/page-title";
import { Room } from "@/components/room";
import { ScheduleTable } from "@/components/schedule-table";
import { Ticker } from "@/components/ticker";
import { linkButton } from "@/lib/link-button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EXAMPLE_TITLE, optimalPlan } from "@/lib/example";
import { TIME_LIMIT_S } from "@/lib/event";
import { otherWarnings, weakSpots } from "@/lib/checks";
import { useSolved } from "@/lib/store";

export function ResultsPage() {
  const solved = useSolved();
  if (solved === undefined) return <div className="min-h-[70vh]" aria-busy="true" />;
  const plan = solved?.plan ?? optimalPlan;
  return (
    <div>
      <PageTitle title={solved?.form.title ?? EXAMPLE_TITLE} actions={<>
        <Link href="/optimize/" className={linkButton("outline", "h-11 px-4")}>{solved ? "Change the setup" : "Plan your own"}</Link>
        <Link href="/compare/" className={linkButton("default", "h-11 px-4")}>Compare before and after</Link>
      </>}>
        <p>{plan.hosts.length} hosts, {plan.fams.length} fams, {plan.rounds} round{plan.rounds === 1 ? "" : "s"}. {solved ? "Solved in this browser." : "This is the example, solved ahead of time in Python."}</p>
      </PageTitle>
      <Summary plan={plan} />
      <Tabs defaultValue="room" className="mt-10">
        <TabsList className="mb-5 h-11!">
          <TabsTrigger value="room" className="px-4">Room</TabsTrigger>
          <TabsTrigger value="schedule" className="px-4">Schedule</TabsTrigger>
          <TabsTrigger value="charts" className="px-4">Charts</TabsTrigger>
        </TabsList>
        <TabsContent value="room"><p className="mb-4 text-muted-foreground">Select a table to see why the solver chose that pairing.</p><Room plan={plan} explain /></TabsContent>
        <TabsContent value="schedule"><ScheduleTable plan={plan} /></TabsContent>
        <TabsContent value="charts" className="grid grid-cols-1 gap-6"><Card className="min-w-0"><CardContent><FamTotals plan={plan} /></CardContent></Card><Card className="min-w-0"><CardContent><ScoreMatrix plan={plan} /></CardContent></Card></TabsContent>
      </Tabs>
      <WorthChecking plan={plan} />
    </div>
  );
}

function WorthChecking({ plan }: { plan: EventPlan }) {
  const weak = weakSpots(plan), other = otherWarnings(plan);
  if (!weak.length && !other.length) return null;
  return (
    <section className="mt-10 border-t pt-8">
      <h2 className="text-lg font-semibold">Worth checking</h2>
      <ul className="mt-3 grid max-w-[75ch] gap-3 text-muted-foreground">
        {weak.slice(0, 3).map((w) => <li key={w.fam}>{w.facts} {w.advice}</li>)}
        {weak.length > 3 ? <li>{weak.length - 3} more {weak.length === 4 ? "fam scores" : "fams score"} well below the median.</li> : null}
        {other.map((w) => <li key={w}>{w}</li>)}
      </ul>
    </section>
  );
}

function Summary({ plan }: { plan: EventPlan }) {
  const proven = provenOptimal(plan);
  const weak = zeroSlots(plan).length, open = openSlots(plan).length;
  const uneven = plan.hosts.length !== plan.fams.length;
  const total = plan.assignments.length;
  const items = [
    { label: "Match score", value: <Ticker value={plan.totalScore} /> },
    { label: "Pairings that share an interest", value: <>{total - weak}<span className="text-xl font-normal text-muted-foreground"> of {total}</span></> },
    ...(open ? [{ label: "Tables without a host", value: <>{open}<span className="text-xl font-normal text-muted-foreground"> over the night</span></> }] : []),
    { label: "Solve time", value: <>{plan.runtimeS < 0.01 ? "under 0.01" : plan.runtimeS.toFixed(plan.runtimeS < 1 ? 3 : 1)}<span className="text-xl font-normal text-muted-foreground"> s</span></> },
  ];
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <div data-testid="proof" className={`flex items-start gap-3 rounded-xl p-4 ${proven ? "bg-accent text-accent-foreground" : "bg-warn-soft text-warn"}`}>
        {proven ? <Check className="mt-0.5 size-5 shrink-0" aria-hidden /> : <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />}
        <p>{proven
          ? <><strong>Proven optimal.</strong> {uneven ? "The solver spread the empty rounds fairly first. No plan that fair scores higher." : "The solver's upper bound equals this score, so no plan under these rules scores higher."}</>
          : <><strong>Not proven optimal.</strong> The solver reached its {TIME_LIMIT_S} second limit. This is the best plan it found, and a better one may exist.</>}</p>
      </div>
      <dl className="mt-6 flex flex-wrap gap-x-14 gap-y-6">
        {items.map((s) => <div key={s.label}><dt className="text-sm text-muted-foreground">{s.label}</dt><dd className="mt-1 text-4xl font-semibold tracking-tight">{s.value}</dd></div>)}
      </dl>
    </motion.div>
  );
}
