import Link from "next/link";
import { HeroRotation } from "@/components/hero-rotation";
import { linkButton } from "@/lib/link-button";
import { PLANNER } from "@/lib/links";
import { meta } from "@/lib/example";

const RULES = [
  ["One table per round", "Every host sits with one fam at a time, and every fam has one host."],
  ["No repeat visits", "A host never returns to the same fam. A strong match used in round 1 is gone for round 2."],
  ["Shared interests count", "A pairing scores by how much a host's fields overlap with the fam's interests."],
];
// The shadow carries the color to both edges of the window without making the page wider.
const band = "shadow-[0_0_0_100vmax_var(--band)] [clip-path:inset(0_-100vmax)] bg-(--band)";

export default function Home() {
  return (
    <div className="-mb-20">
      <section className="grid items-center gap-12 py-10 lg:grid-cols-2 lg:gap-16 lg:py-14">
        <div>
          <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem]">Match alumni to student tables by shared interests</h1>
          <p className="mt-5 max-w-[46ch] text-lg text-muted-foreground sm:text-xl">No pair meets twice, and the solver proves when no plan scores higher.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/optimize/" className={linkButton("default", "h-12 px-5 text-base")}>Start planning</Link>
            <Link href="/results/" className={linkButton("outline", "h-12 px-5 text-base")}>See an example schedule</Link>
          </div>
        </div>
        <HeroRotation />
      </section>

      <section aria-labelledby="result" className={`${band} [--band:var(--card)]`}>
        <div className="grid items-center gap-10 py-14 lg:grid-cols-2 lg:gap-16 lg:py-18">
          <div>
            <h2 id="result" className="text-3xl font-semibold tracking-tight text-balance">I planned the real dinner by hand first</h2>
            <p className="mt-3 max-w-[56ch] text-muted-foreground">
              It had <span data-k="H">{meta.H}</span> host tables, <span data-k="G">{meta.G}</span> fams, <span data-k="admits">{meta.admits}</span> admitted students, and <span data-k="R">{meta.R}</span> rounds. My plan followed every rule. The solver found a better one.
            </p>
            <Link href="/compare/" className="mt-3 inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4">Compare the two plans</Link>
          </div>
          <dl className="flex gap-10 sm:gap-14">
            <Score label="My match score" k="hand_total" value={meta.hand_total} none={meta.hand_zeros} />
            <Score label="The solver's" k="total_score" value={meta.total_score} none={meta.solver_zeros} strong />
          </dl>
        </div>
      </section>

      <section aria-labelledby="rules" className="py-14 lg:py-18">
        <h2 id="rules" className="text-2xl font-semibold tracking-tight">What the solver has to respect</h2>
        <dl className="mt-7 grid gap-8 md:grid-cols-3">
          {RULES.map(([t, d]) => <div key={t}><dt className="font-semibold">{t}</dt><dd className="mt-1.5 text-muted-foreground">{d}</dd></div>)}
        </dl>
      </section>

      <section aria-labelledby="planner" className={`${band} text-accent-foreground [--band:var(--accent)]`}>
        <div className="flex flex-col gap-5 py-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 id="planner" className="text-2xl font-semibold tracking-tight text-foreground">Running a real event?</h2>
            <p className="mt-2 max-w-[60ch]">The full planner prints seating charts and host cards, runs the clock on the night, and updates the plan when someone cancels.</p>
          </div>
          <a href={PLANNER} className={linkButton("outline", "h-12 self-start px-5 text-base text-foreground md:self-auto")}>Open the dinner planner</a>
        </div>
      </section>
    </div>
  );
}

function Score({ label, k, value, none, strong }: { label: string; k: string; value: number; none: number; strong?: boolean }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd><span data-k={k} className={`block text-7xl leading-none font-semibold tracking-tight tabular-nums sm:text-8xl ${strong ? "text-primary" : ""}`}>{value}</span><span className="mt-3 block text-muted-foreground">{none} pairings share nothing</span></dd>
    </div>
  );
}
