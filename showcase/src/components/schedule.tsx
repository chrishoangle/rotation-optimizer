"use client";

import { useState } from "react";
import type { EventPlan } from "@solver/planning";
import type { Seat } from "@/components/why";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { famTotal } from "@/lib/event";
import { cn } from "@/lib/utils";

type Ask = (seat: Seat) => void;
const roundsOf = (plan: EventPlan) => Array.from({ length: plan.rounds }, (_, k) => k + 1);
const link = "rounded-sm text-left font-medium underline decoration-input underline-offset-4 outline-none hover:decoration-foreground focus-visible:ring-3 focus-visible:ring-ring/50";

function seatAt(plan: EventPlan, round: number, famId: string) {
  const a = plan.assignments.find((x) => x.round === round && x.groupId === famId);
  const host = a && plan.hosts.find((h) => h.hostId === a.hostId);
  const fam = plan.fams.find((f) => f.groupId === famId);
  return host && fam ? { host, shared: host.tags.filter((t) => fam.interests.includes(t)).slice(0, 3).join(", ") } : null;
}
const Shared = ({ words, lead = "" }: { words: string; lead?: string }) =>
  <span className={cn("block text-sm", words ? "text-muted-foreground" : "text-warn")}>{words ? lead + words : "No shared interest"}</span>;

export function RoundTabs({ rounds, round, onRound }: { rounds: number; round: number; onRound: (r: number) => void }) {
  return (
    <Tabs value={round} onValueChange={(v) => onRound(Number(v))}>
      <TabsList className="h-11!" aria-label="Round">
        {Array.from({ length: rounds }, (_, i) => i + 1).map((r) => <TabsTrigger key={r} value={r} className="min-w-9 px-3">{rounds > 4 ? <><span className="sr-only">Round </span>{r}</> : `Round ${r}`}</TabsTrigger>)}
      </TabsList>
    </Tabs>
  );
}

/** A phone shows one round with the host first. Wider screens show every round across a fam's row. */
export function Schedule({ plan, onAsk }: { plan: EventPlan; onAsk: Ask }) {
  const [round, setRound] = useState(1);
  return (
    <>
      <div className="md:hidden">
        {plan.rounds > 1 ? <RoundTabs rounds={plan.rounds} round={round} onRound={setRound} /> : null}
        <ul aria-label={`Round ${round}`} className="mt-3 divide-y border-y text-base">
          {plan.fams.map((f, i) => {
            const s = seatAt(plan, round, f.groupId);
            return (
              <li key={f.groupId} className="flex gap-4 py-3">
                <span className="w-6 shrink-0 text-right text-muted-foreground tabular-nums"><span className="sr-only">Table </span>{i + 1}</span>
                <div className="min-w-0 break-words">
                  {s ? <button type="button" className={cn(link, "-my-2.5 py-2.5")} onClick={() => onAsk({ round, famId: f.groupId })}>{s.host.name}</button> : <span className="text-muted-foreground">No host this round</span>}
                  <span className="block">{s ? "sits with " : ""}{f.name}</span>
                  {s ? <Shared words={s.shared} lead="Both list " /> : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="hidden overflow-x-auto md:block" tabIndex={plan.rounds > 3 ? 0 : undefined} role="region" aria-label="Schedule">
        <table className="w-full border-separate border-spacing-0 text-base">
          <thead>
            <tr className="text-left text-sm text-muted-foreground [&>th]:border-b [&>th]:pb-2 [&>th]:font-normal">
              <th scope="col" className="sticky left-0 z-10 bg-background">Table and fam</th>
              {roundsOf(plan).map((r) => <th key={r} scope="col" className="px-4">Round {r}</th>)}
              <th scope="col" className="text-right">Score</th>
            </tr>
          </thead>
          <tbody>
            {plan.fams.map((f, i) => (
              <tr key={f.groupId} className="align-top [&>*]:border-b [&>*]:py-3">
                <th scope="row" className="sticky left-0 z-10 w-60 min-w-48 bg-background pr-3 text-left font-semibold"><span className="flex gap-3"><span className="w-5 shrink-0 text-right font-normal text-muted-foreground tabular-nums">{i + 1}</span>{f.name}</span></th>
                {roundsOf(plan).map((r) => {
                  const s = seatAt(plan, r, f.groupId);
                  return <td key={r} className="min-w-44 px-4">{s ? <><button type="button" className={link} onClick={() => onAsk({ round: r, famId: f.groupId })}>{s.host.name}</button><Shared words={s.shared} /></> : <span className="text-muted-foreground">No host this round</span>}</td>;
                })}
                <td className="text-right tabular-nums">{famTotal(plan, f.groupId)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Select a host to see why the solver chose that pairing.</p>
    </>
  );
}

/** Where each host goes, round by round: the list to read out or hand over. */
export function ByHost({ plan }: { plan: EventPlan }) {
  return (
    <ul aria-label="Each host's night" className="divide-y border-y text-base">
      {plan.hosts.map((h) => (
        <li key={h.hostId} className="grid gap-x-6 gap-y-1 py-3 sm:grid-cols-[14rem_1fr]">
          <span className="font-semibold break-words">{h.name}</span>
          <ol className="grid gap-1">
            {roundsOf(plan).map((r) => {
              const at = plan.fams.findIndex((f) => plan.assignments.some((a) => a.round === r && a.hostId === h.hostId && a.groupId === f.groupId));
              return <li key={r} className="flex gap-4"><span className="w-18 shrink-0 text-muted-foreground">Round {r}</span>{at < 0 ? <span className="text-muted-foreground">Sits out</span> : <span>Table {at + 1}, {plan.fams[at].name}</span>}</li>;
            })}
          </ol>
        </li>
      ))}
    </ul>
  );
}
