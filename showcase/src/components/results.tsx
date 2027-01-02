"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, TriangleAlert } from "lucide-react";
import { scheduleCsv } from "@solver/export";
import { type EventPlan, openSlots, provenOptimal, zeroSlots } from "@solver/planning";
import { FamTotals, ScoreMatrix } from "@/components/charts";
import { Room } from "@/components/room";
import { ByHost, Schedule } from "@/components/schedule";
import { type Seat, Why } from "@/components/why";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { otherWarnings, weakSpots } from "@/lib/checks";
import { TIME_LIMIT_S } from "@/lib/event";
import { exampleForm, optimalPlan } from "@/lib/example";
import { plannerLink } from "@/lib/handoff";
import { linkButton } from "@/lib/link-button";
import { PLANNER } from "@/lib/links";
import { type Solved, useSolved } from "@/lib/store";

const EXAMPLE: Solved = { form: exampleForm, plan: optimalPlan };

export function ResultsPage() {
  const solved = useSolved();
  const [asked, setAsked] = useState<Seat | null>(null);
  const shown = solved ?? EXAMPLE, { plan } = shown;
  const open = openSlots(plan).length;
  return (
    // The example is in the page as built. `data-example` hides it from a visitor whose own plan is about to replace it.
    <div data-example={solved === undefined || undefined}>
      <div className="flex flex-col gap-5 pt-8 pb-8 sm:pt-10 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight break-words sm:text-4xl">{shown.form.title}</h1>
          <p className="mt-2 text-lg" data-testid="shared">{plan.assignments.length - zeroSlots(plan).length} of {plan.assignments.length} conversations share an interest.{open ? ` ${open} table${open === 1 ? " has" : "s have"} no host for a round.` : ""}</p>
          <p className="mt-1 text-sm text-muted-foreground">{solved ? `Solved in this browser in ${plan.runtimeS < 0.1 ? "under 0.1" : plan.runtimeS.toFixed(1)} seconds.` : "This is the example, solved ahead of time in Python."}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <OpenInPlanner solved={shown} />
          <Button type="button" variant="outline" className="h-12 flex-1 px-5 text-base" onClick={() => download(plan)}>Download CSV</Button>
          <Link href="/optimize/" className={linkButton("outline", "h-12 flex-1 px-5 text-base")}>{solved ? "Change setup" : "Plan your own"}</Link>
        </div>
      </div>
      <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_280px]">
        <aside className="grid gap-8 lg:order-last"><Proof plan={plan} /><div className="hidden lg:grid"><Notes plan={plan} /></div></aside>
        <Tabs defaultValue="schedule" className="min-w-0">
          <TabsList className="mb-5 h-11! w-full sm:w-fit" aria-label="What to show">
            <TabsTrigger value="schedule" className="sm:px-4">Schedule</TabsTrigger>
            <TabsTrigger value="host" className="sm:px-4">By host</TabsTrigger>
            <TabsTrigger value="scores" className="sm:px-4">Scores</TabsTrigger>
            <TabsTrigger value="room" className="sm:px-4">Room</TabsTrigger>
          </TabsList>
          <TabsContent value="schedule"><Schedule plan={plan} onAsk={setAsked} /></TabsContent>
          <TabsContent value="host"><ByHost plan={plan} /></TabsContent>
          <TabsContent value="scores" className="grid grid-cols-1 gap-12"><FamTotals plan={plan} /><ScoreMatrix plan={plan} /></TabsContent>
          <TabsContent value="room"><Room plan={plan} onAsk={setAsked} /></TabsContent>
        </Tabs>
        <div className="grid lg:hidden"><Notes plan={plan} /></div>
      </div>
      <Why plan={plan} seat={asked} onClose={() => setAsked(null)} />
    </div>
  );
}

/** An ordinary link to the planner until the dinner has been packed into it. */
function OpenInPlanner({ solved }: { solved: Solved }) {
  const [href, setHref] = useState(PLANNER);
  useEffect(() => {
    let stale = false;
    plannerLink(solved).then((h) => { if (!stale) setHref(h); }, () => { /* No CompressionStream: the planner opens empty. */ });
    return () => { stale = true; };
  }, [solved]);
  return <a href={href} className={linkButton("default", "h-12 w-full px-5 text-base sm:w-auto")}>Open this dinner in the planner</a>;
}

function download(plan: EventPlan) {
  const url = URL.createObjectURL(new Blob([scheduleCsv(plan)], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: "rotation.csv" }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Proof({ plan }: { plan: EventPlan }) {
  const score = plan.totalScore, proven = provenOptimal(plan);
  // A score of 0 can be proven, but calling it the best plan would hide that nothing matched.
  const good = proven && score > 0;
  const Icon = good ? Check : TriangleAlert;
  return (
    <div data-testid="proof" className={`flex items-start gap-3 rounded-xl p-4 ${good ? "bg-accent text-accent-foreground" : "bg-warn-soft text-warn"}`}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p>{good ? <><strong>Proven best.</strong> {plan.hosts.length === plan.fams.length
        ? `No plan under these rules scores higher than ${score}.`
        : `The solver spread the empty rounds fairly first. No plan that fair scores higher than ${score}.`}</>
        : proven ? <><strong>This plan scores 0.</strong> No pairing your rules allow shares an interest.</>
          : <><strong>Not proven best.</strong> The solver stopped at its {TIME_LIMIT_S} second limit with a score of {score}. A better plan may exist.</>}</p>
    </div>
  );
}

/** What could be better, and where to go next. */
function Notes({ plan }: { plan: EventPlan }) {
  const weak = weakSpots(plan), other = otherWarnings(plan);
  const more = weak.length - 3;
  return (
    <div className="grid gap-8">
      {weak.length || other.length ? (
        <section>
          <h2 className="text-lg font-semibold">{weak.length === 1 ? "One fam needs a better match" : weak.length ? `${weak.length} fams need a better match` : "Worth checking"}</h2>
          <ul className="mt-2 grid gap-4 text-muted-foreground">
            {weak.slice(0, 3).map((w) => <li key={w.fam} className="grid gap-2"><p>{w.facts}</p><p>{w.advice}</p></li>)}
            {more > 0 ? <li>{more} more {more === 1 ? "fam scores" : "fams score"} well below the median.</li> : null}
            {other.map((w) => <li key={w}>{w}</li>)}
          </ul>
          <Link href="/optimize/" className="mt-2 inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4">Edit hosts and run again</Link>
        </section>
      ) : null}
      <p className="text-muted-foreground">The planner prints this schedule, swaps seats, and makes a link to share.</p>
      <section>
        <h2 className="text-lg font-semibold">Is it better than a simpler plan?</h2>
        <Link href="/compare/" className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4">Compare before and after</Link>
      </section>
    </div>
  );
}
