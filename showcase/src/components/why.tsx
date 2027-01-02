"use client";

import { explainPairing } from "@solver/explain";
import { type EventPlan, hostName } from "@solver/planning";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** A table in one round, named by the fam that sits there. */
export interface Seat { round: number; famId: string }

/** Says why the solver chose one pairing, in the planner's own words. */
export function Why({ plan, seat, onClose }: { plan: EventPlan; seat: Seat | null; onClose: () => void }) {
  const fam = seat && plan.fams.find((f) => f.groupId === seat.famId);
  return (
    <Dialog open={!!fam} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent>
        {seat && fam ? <>
          <DialogHeader><DialogTitle>Why this pairing?</DialogTitle><DialogDescription>{fam.name}, round {seat.round}</DialogDescription></DialogHeader>
          <div className="grid gap-3">{explainPairing(plan, seat.round, fam.groupId).lines.map((l) => <p key={l}>{l.replace(" To insist, choose a host below.", "")}</p>)}</div>
          <ul className="border-t pt-3 text-muted-foreground">
            {plan.assignments.filter((a) => a.groupId === fam.groupId).sort((a, b) => a.round - b.round).map((a) => <li key={a.round}>Round {a.round}: {hostName(plan, a.hostId)}, score {a.score}</li>)}
          </ul>
        </> : null}
      </DialogContent>
    </Dialog>
  );
}
