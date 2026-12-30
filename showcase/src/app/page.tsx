import Link from "next/link";
import { HeroRotation } from "@/components/hero-rotation";
import { StartButton } from "@/components/start-button";
import { Ticker } from "@/components/ticker";
import { linkButton } from "@/lib/link-button";
import { PLANNER } from "@/components/site-chrome";
import { bottleneck, meta } from "@/lib/example";

const RULES = [
  ["One table per round", "Every host sits with exactly one fam at a time, and every fam has exactly one host."],
  ["No repeat visits", "A host never returns to the same fam. A strong match used in round 1 is gone for round 2."],
  ["Shared interests count", "Each pairing scores by how much a host's fields overlap with what the fam wants to hear about."],
];

export default function Home() {
  return (
    <>
      <section className="grid items-center gap-10 py-12 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:py-16">
        <div>
          <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl">Dinner rotations with proof that none score higher</h1>
          <p className="mt-5 max-w-[58ch] text-lg text-muted-foreground">
            Students stay at their table while alumni hosts move each round. This solver seats everyone by shared interests, never repeats a pair, and proves its plan is the best one.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <StartButton />
            <Link href="/compare/" className={linkButton("outline", "h-12 px-5 text-base")}>See it beat my plan</Link>
          </div>
        </div>
        <HeroRotation />
      </section>

      <section aria-labelledby="result" className="border-t py-14">
        <h2 id="result" className="text-2xl font-semibold tracking-tight">I planned the real dinner by hand first</h2>
        <p className="mt-3 max-w-[68ch] text-muted-foreground">
          The night had <span data-k="H">{meta.H}</span> host tables, <span data-k="G">{meta.G}</span> fams, <span data-k="admits">{meta.admits}</span> admitted students, and <span data-k="R">{meta.R}</span> rounds. My rotation followed every rule. The solver found one that scores <span data-k="total_score">{meta.total_score}</span>, and its upper bound is also <span data-k="objective_bound">{meta.objective_bound}</span>, so nothing better exists.
        </p>
        <dl className="mt-8 grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-[1fr_1fr_1.2fr]">
          <Stat label="My plan's match score" value={meta.hand_total} note={`${meta.hand_zeros} pairings share no interest`} />
          <Stat label="The solver's match score" value={meta.total_score} note={`${meta.solver_zeros} pairings share no interest`} strong />
          <div className="bg-card p-6">
            <dt className="text-sm text-muted-foreground">Why {meta.min_zero_slots} are left</dt>
            <dd className="mt-2">{bottleneck.fams.length} fams need {bottleneck.demand} matching visits, and the hosts who match them can only make {bottleneck.capacity}. <Link href="/about/#forced" className="text-primary underline underline-offset-4">Read the short proof</Link></dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="rules" className="border-t py-14">
        <h2 id="rules" className="text-2xl font-semibold tracking-tight">What the solver has to respect</h2>
        <dl className="mt-8 grid gap-8 md:grid-cols-3">
          {RULES.map(([t, d]) => <div key={t}><dt className="font-semibold">{t}</dt><dd className="mt-2 text-muted-foreground">{d}</dd></div>)}
        </dl>
      </section>

      <section aria-labelledby="planner" className="rounded-xl border bg-card p-6 sm:p-8">
        <h2 id="planner" className="text-xl font-semibold tracking-tight">Running a real event?</h2>
        <p className="mt-2 max-w-[68ch] text-muted-foreground">The full planner prints seating charts and host cards, runs the clock on the night, and updates the plan when someone cancels.</p>
        <a href={PLANNER} className={linkButton("outline", "mt-5 h-11 px-4")}>Open the dinner planner</a>
      </section>
    </>
  );
}

function Stat({ label, value, note, strong }: { label: string; value: number; note: string; strong?: boolean }) {
  return (
    <div className="bg-card p-6">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd><Ticker value={value} className={`mt-1 block text-5xl font-semibold ${strong ? "text-primary" : ""}`} /><span className="mt-2 block text-sm text-muted-foreground">{note}</span></dd>
    </div>
  );
}
