import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { REPO } from "@/components/site-chrome";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { bottleneck, meta, optimalPlan } from "@/lib/example";

export const metadata: Metadata = { title: "About" };

// CP-SAT: benchmarks/rounds_sweep.py. HiGHS: showcase/scripts/rounds-sweep.mjs.
// Both are recorded, with their hardware, in docs/algorithm.md.
const SWEEP: [number, number, string, string][] = [
  [1, 193, "0.004 s", "0.008 s"], [2, 341, "0.008 s", "0.013 s"], [3, 442, "0.069 s", "0.011 s"],
  [4, 497, "Not in 10 s", "0.017 s"], [5, 515, "Not in 10 s", "0.015 s"], [10, 542, "Not in 10 s", "0.026 s"],
];
const fam = (id: string) => optimalPlan.fams.find((f) => f.groupId === id)!.name;
const host = (id: string) => optimalPlan.hosts.find((h) => h.hostId === id)!.name;
const nonzero = bottleneck.nonzero_hosts as Record<string, string[]>;
const capacity = Object.entries(bottleneck.host_capacity);

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return <section aria-labelledby={id} className="border-t py-10"><h2 id={id} className="scroll-mt-6 text-2xl font-semibold tracking-tight">{title}</h2><div className="mt-4 grid grid-cols-1 gap-4 [&>p]:max-w-[68ch]">{children}</div></section>;
}
const Formula = ({ children }: { children: React.ReactNode }) => <pre className="overflow-x-auto rounded-lg bg-muted px-4 py-3 font-mono text-sm leading-relaxed" tabIndex={0}>{children}</pre>;

export default function About() {
  return (
    <div>
      <PageTitle title="How the optimizer works"><p>The dinner becomes a set of yes or no decisions with a score. A solver searches them and stops only when it can show nothing better is left.</p></PageTitle>

      <Section id="model" title="The model">
        <p>For every host h, fam f, and round r there is one decision: does h sit with f in round r? With {meta.H} hosts, {meta.G} fams, and {meta.R} rounds, that is {meta.H * meta.G * meta.R} decisions.</p>
        <Formula>{`x[h, f, r] is 0 or 1

C1  each host sits at one table per round     sum over f of x[h, f, r] = 1
C2  each fam has one host per round           sum over h of x[h, f, r] = 1
C3  no pair meets twice                       sum over r of x[h, f, r] <= 1

maximize the sum of score(h, f) * x[h, f, r]`}</Formula>
        <p>When the counts differ, some seats stay empty. The solver spreads those evenly first, then maximizes the score.</p>
      </Section>

      <Section id="score" title="The score">
        <p>A pairing scores by the overlap between the host&apos;s fields and the fam&apos;s interests, from 0 for nothing in common to 100 for identical lists.</p>
        <Formula>score(h, f) = round(100 * shared words / all distinct words across both lists)</Formula>
        <p>Dividing by all the words keeps a host who lists everything from looking like the best match for everyone.</p>
      </Section>

      <Section id="proof" title="What proven optimal means">
        <p>While it searches, the solver keeps two numbers: the best plan found so far, and an upper bound that no plan can pass. When they meet, the search is over. For the dinner both are {meta.total_score}.</p>
        <p>If time runs out first, this site says the plan is not proven, even when it might be the best one.</p>
      </Section>

      <Section id="forced" title={`Why ${meta.min_zero_slots} pairings share nothing`}>
        <p>The best plan still has {meta.solver_zeros} pairings with no shared interest. Counting shows that no plan can have fewer. These four fams match very few hosts:</p>
        <div className="overflow-x-auto rounded-xl border bg-card"><Table>
          <TableHeader><TableRow><TableHead className="px-4">Fam</TableHead><TableHead className="px-4">Hosts that share an interest</TableHead></TableRow></TableHeader>
          <TableBody>{bottleneck.fams.map((f) => <TableRow key={f}><TableCell className="px-4 py-3 font-medium">{fam(f)}</TableCell><TableCell className="px-4 py-3">{nonzero[f].map(host).join(", ")}</TableCell></TableRow>)}</TableBody>
        </Table></div>
        <p>Together they need {bottleneck.demand} matching visits. A host makes at most {meta.R} visits and never the same fam twice, so these hosts can supply {capacity.map(([h, n]) => `${n} from ${host(h)}`).join(", ")}: {bottleneck.capacity} in all. At least {bottleneck.shortfall} visits must go unmatched.</p>
      </Section>

      <Section id="limits" title="The same best score, a very different proof">
        <p>These are the times to prove the best score for the same {meta.H} hosts and {meta.G} fams as rounds are added. Both solvers find the same score every time. From four rounds on, the Python solver finds it but cannot prove it within 10 seconds.</p>
        <div className="overflow-x-auto rounded-xl border bg-card"><Table>
          <TableHeader><TableRow>{["Rounds", "Best score", "CP-SAT, in Python", "HiGHS, used on this site"].map((h) => <TableHead key={h} className="px-4">{h}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{SWEEP.map(([r, score, cp, hi]) => <TableRow key={r}><TableCell className="px-4 py-3">{r}</TableCell><TableCell className="px-4">{score}</TableCell><TableCell className={`px-4 ${cp.startsWith("Not") ? "text-warn" : ""}`}>{cp}</TableCell><TableCell className="px-4">{hi}</TableCell></TableRow>)}</TableBody>
        </Table></div>
        <p>With equal counts and no rules, the rounds can be set aside: pick which pairs meet at all, then split them into rounds afterwards. That smaller problem is a linear program, and it gives the same best score at every size here. HiGHS starts from linear programs, which may be why its proof is quick.</p>
        <p className="text-sm text-muted-foreground">CP-SAT: OR-Tools 9.15.6755, Python 3.10.12, in a 4 vCPU aarch64 Linux VM on an Apple Silicon MacBook Pro. HiGHS: 1.15.3 under Node 24.15.0 on an Apple M3 Pro, median of three runs. The machines differ, so compare what was proven, not small gaps in time.</p>
      </Section>

      <Section id="two" title="Two solvers that check each other">
        <p>The original is a Python package built on Google OR-Tools CP-SAT. This site runs a TypeScript version on HiGHS, compiled to WebAssembly, so no server is involved. Tests compare the two on 51 scheduling cases and require the same best score on each.</p>
        <p>The dinner here is described by field and group only. No host or student is named.</p>
        <p><a className="text-primary underline underline-offset-4" href={`${REPO}/blob/main/docs/algorithm.md`}>Read the full algorithm notes</a></p>
      </Section>
    </div>
  );
}
