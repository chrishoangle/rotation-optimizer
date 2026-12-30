"use client";

import { createRef, useMemo, useRef, useState } from "react";
import { AnimatedBeam } from "@/components/ui/animated-beam";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { optimalPlan as plan } from "@/lib/example";

/** The real optimal schedule: a line from every host to the fam they sit with. */
export function HeroRotation() {
  const [round, setRound] = useState(1);
  const box = useRef<HTMLDivElement>(null);
  const refs = useMemo(() => ({
    hosts: new Map(plan.hosts.map((h) => [h.hostId, createRef<HTMLSpanElement>()])),
    fams: new Map(plan.fams.map((f) => [f.groupId, createRef<HTMLSpanElement>()])),
  }), []);
  const unmatched = plan.assignments.filter((a) => a.round === round && a.score === 0).length;
  const seats = plan.assignments.filter((a) => a.round === round);
  return (
    <figure className="rounded-xl border bg-card p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <figcaption className="text-sm text-muted-foreground">Who sits with whom</figcaption>
        <Tabs value={round} onValueChange={(v) => setRound(Number(v))}>
          <TabsList className="h-10!">
            <TabsTrigger value={1} className="px-3">Round 1</TabsTrigger>
            <TabsTrigger value={2} className="px-3">Round 2</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <div ref={box} className="relative grid grid-cols-[minmax(0,1fr)_64px_minmax(0,1fr)] text-xs sm:grid-cols-[minmax(0,1fr)_110px_minmax(0,1fr)] sm:text-[13px]">
        <ul aria-label="Hosts" className="grid auto-rows-[2.5rem]">
          {plan.hosts.map((h) => (
            <li key={h.hostId} className="flex items-center justify-end gap-2 text-right leading-tight">
              <span>{h.name}</span><span ref={refs.hosts.get(h.hostId)} className="size-2.5 shrink-0 rounded-full bg-primary" />
            </li>
          ))}
        </ul>
        <span />
        <ul aria-label="Fams" className="grid auto-rows-[2.5rem]">
          {plan.fams.map((f) => (
            <li key={f.groupId} className="flex items-center gap-2 leading-tight">
              <span ref={refs.fams.get(f.groupId)} className="size-2.5 shrink-0 rounded-full border-2 border-foreground bg-card" /><span>{f.name}</span>
            </li>
          ))}
        </ul>
        {seats.map((a, i) => (
          <AnimatedBeam key={`${round}-${a.hostId}`} containerRef={box} fromRef={refs.hosts.get(a.hostId)!} toRef={refs.fams.get(a.groupId)!}
            pathColor={a.score ? "var(--primary)" : "var(--warn)"} pathOpacity={0.45} pathWidth={1.75}
            gradientStartColor="var(--primary)" gradientStopColor="var(--primary)" duration={2.4} delay={i * 0.08} repeat={0} />
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        <span aria-hidden className="mr-2 inline-block h-0.5 w-5 bg-warn align-middle" />
        An amber line is a pairing with no shared interest. Round {round} has {unmatched || "none"}.
      </p>
    </figure>
  );
}
