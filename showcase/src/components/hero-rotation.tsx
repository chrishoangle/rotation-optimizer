"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { RoundTabs } from "@/components/schedule";
import { optimalPlan as plan } from "@/lib/example";

const row = "flex h-9 items-center gap-2 leading-tight sm:h-11";

/** The real best schedule: a line from every host to the fam they sit with. Lines move when the round changes. */
export function HeroRotation() {
  const [round, setRound] = useState(1);
  const still = useReducedMotion();
  const n = plan.hosts.length;
  const unmatched = plan.assignments.filter((a) => a.round === round && !a.score).length;
  return (
    <figure>
      <div className="mb-4 flex items-center justify-between gap-3">
        <figcaption className="font-semibold">Alumni move, students stay</figcaption>
        <RoundTabs rounds={plan.rounds} round={round} onRound={setRound} />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)] text-xs sm:grid-cols-[minmax(0,1fr)_132px_minmax(0,1fr)] sm:text-sm">
        <ul aria-label="Hosts">
          {plan.hosts.map((h) => <li key={h.hostId} className={`${row} justify-end text-right`}>{h.name}<span aria-hidden className="size-2.5 shrink-0 rounded-full bg-primary" /></li>)}
        </ul>
        <svg aria-hidden viewBox={`0 0 100 ${n}`} preserveAspectRatio="none" className="size-full" fill="none">
          {plan.hosts.map((h, i) => {
            const a = plan.assignments.find((x) => x.round === round && x.hostId === h.hostId);
            if (!a) return null;
            const from = i + 0.5, to = plan.fams.findIndex((f) => f.groupId === a.groupId) + 0.5;
            return (
              <motion.path key={h.hostId} initial={false} animate={{ d: `M0,${from} C50,${from} 50,${to} 100,${to}` }} transition={{ duration: still ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
                vectorEffect="non-scaling-stroke" strokeWidth={2} strokeDasharray={a.score ? undefined : "6 4"} className={a.score ? "stroke-primary" : "stroke-warn"} />
            );
          })}
        </svg>
        <ul aria-label="Fams">
          {plan.fams.map((f) => <li key={f.groupId} className={row}><span aria-hidden className="size-2.5 shrink-0 rounded-full border-2 border-foreground" />{f.name}</li>)}
        </ul>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">A dashed line is a pairing with no shared interest. Round {round} has {unmatched || "none"}.</p>
    </figure>
  );
}
