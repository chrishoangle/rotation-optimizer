"use client";

import { useEffect, useId, useState } from "react";
import { Pause, Play } from "lucide-react";
import { LayoutGroup, motion } from "motion/react";
import { explainPairing } from "@solver/explain";
import { type EventPlan, hostName } from "@solver/planning";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

/** The room for one round at a time. Fams stay put and hosts slide to their next table. */
export function Room({ plan, explain = false }: { plan: EventPlan; explain?: boolean }) {
  const group = useId();
  const [round, setRound] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [asked, setAsked] = useState<string | null>(null);
  const last = plan.rounds;
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (round >= last) setPlaying(false);
      else setRound(round + 1);
    }, 1600);
    return () => clearTimeout(t);
  }, [playing, round, last]);

  const resting = plan.hosts.filter((h) => plan.hostBreaks[h.hostId]?.includes(round));
  const asking = asked ? plan.fams.find((f) => f.groupId === asked) : undefined;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs value={round} onValueChange={(v) => { setPlaying(false); setRound(Number(v)); }}>
          <TabsList className="h-11!">
            {Array.from({ length: last }, (_, i) => i + 1).map((r) => <TabsTrigger key={r} value={r} className="min-w-9 px-3">{last > 4 ? <><span className="sr-only">Round </span>{r}</> : `Round ${r}`}</TabsTrigger>)}
          </TabsList>
        </Tabs>
        {last > 1 ? (
          <Button type="button" variant="outline" className="h-11 px-4" onClick={() => { if (!playing) setRound(1); setPlaying(!playing); }}>
            {playing ? <Pause aria-hidden /> : <Play aria-hidden />}{playing ? "Pause" : "Play the night"}
          </Button>
        ) : null}
      </div>
      <LayoutGroup id={group}>
        <ul data-testid="room" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {plan.fams.map((f, i) => {
            const a = plan.assignments.find((x) => x.round === round && x.groupId === f.groupId);
            const host = a && plan.hosts.find((h) => h.hostId === a.hostId);
            const shared = host ? host.tags.filter((t) => f.interests.includes(t)) : [];
            const inside = (
              <>
                <span className="flex items-baseline justify-between gap-2 text-sm text-muted-foreground"><span>Table {i + 1}</span>{a ? <span>Score {a.score}</span> : null}</span>
                <span className="mt-1 block font-semibold">{f.name}</span>
                <span className="mt-3 mb-2 block">
                  {host ? <motion.span layoutId={host.hostId} transition={{ type: "spring", stiffness: 220, damping: 28 }} className="relative z-10 inline-block rounded-md bg-accent px-2.5 py-1.5 text-sm font-medium text-accent-foreground">{host.name}</motion.span>
                    : <span className="inline-block rounded-md border border-dashed px-2.5 py-1.5 text-sm text-muted-foreground">No host this round</span>}
                </span>
                <span className={cn("mt-auto block text-sm", a && !shared.length ? "text-warn" : "text-muted-foreground")}>{!host ? "" : shared.length ? `Both list ${shared.slice(0, 3).join(", ")}` : "No shared interest"}</span>
              </>
            );
            const box = "flex h-full w-full flex-col items-stretch justify-start rounded-xl border bg-card p-4 text-left";
            return (
              <motion.li key={f.groupId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.04, 0.6), duration: 0.3 }}>
                {explain ? <button type="button" onClick={() => setAsked(f.groupId)} className={cn(box, "cursor-pointer transition-colors outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50")}>{inside}<span className="sr-only">. Why this pairing?</span></button> : <div className={box}>{inside}</div>}
              </motion.li>
            );
          })}
        </ul>
      </LayoutGroup>
      {resting.length ? <p className="mt-4 text-sm text-muted-foreground">Sitting out round {round}: {resting.map((h) => h.name).join(", ")}</p> : null}
      <Dialog open={!!asking} onOpenChange={(o) => { if (!o) setAsked(null); }}>
        <DialogContent>
          {asking ? <>
            <DialogHeader><DialogTitle>Why this pairing?</DialogTitle><DialogDescription>{asking.name}, round {round}</DialogDescription></DialogHeader>
            <div className="grid gap-3">{explainPairing(plan, round, asking.groupId).lines.map((l) => <p key={l}>{l.replace(" To insist, choose a host below.", "")}</p>)}</div>
            <Visits plan={plan} famId={asking.groupId} />
          </> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Visits({ plan, famId }: { plan: EventPlan; famId: string }) {
  const seats = plan.assignments.filter((a) => a.groupId === famId).sort((a, b) => a.round - b.round);
  return <ul className="border-t pt-3 text-sm text-muted-foreground">{seats.map((a) => <li key={a.round}>Round {a.round}: {hostName(plan, a.hostId)}, score {a.score}</li>)}</ul>;
}
