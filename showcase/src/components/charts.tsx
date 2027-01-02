import { pairKey, scoreMatrix } from "@solver/models";
import type { EventPlan } from "@solver/planning";
import { famTotal, median } from "@/lib/event";

export function FamTotals({ plan }: { plan: EventPlan }) {
  const data = plan.fams.map((f) => ({ fam: f.name, total: famTotal(plan, f.groupId) })).sort((a, b) => b.total - a.total);
  const mid = median(data.map((d) => d.total));
  const top = Math.max(1, ...data.map((d) => d.total));
  return (
    <figure>
      <figcaption className="mb-4"><h3 className="text-lg font-semibold">How well each fam did</h3><p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">Total score over the night. The line marks the median, {mid}. The best total can still leave one fam with weak matches.</p></figcaption>
      <ul className="relative grid gap-3 sm:gap-2">
        {data.map((d) => (
          <li key={d.fam} className="grid grid-cols-[1fr_2.5rem] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[13rem_1fr_2.5rem]">
            <span className="col-span-2 sm:col-span-1">{d.fam}</span>
            <span aria-hidden className="relative h-4"><span data-bar className="block h-full rounded-r-sm bg-chart-1" style={{ width: `${(d.total / top) * 100}%` }} /><span className="absolute -inset-y-1 w-0.5 bg-foreground/60" style={{ left: `${(mid / top) * 100}%` }} /></span>
            <span className="text-right font-medium tabular-nums">{d.total}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Every possible pairing, stronger color for higher scores, with the chosen ones outlined and marked by round. */
export function ScoreMatrix({ plan }: { plan: EventPlan }) {
  const scores = scoreMatrix(plan.hosts, plan.fams);
  const top = Math.max(1, ...scores.values());
  const chosen = new Map(plan.assignments.map((a) => [pairKey(a.hostId, a.groupId), a.round]));
  return (
    <figure>
      <figcaption className="mb-4"><h3 className="text-lg font-semibold">Every pairing the solver weighed</h3><p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">Stronger color means more shared interests. Outlined cells are in the plan, with the round marked R1, R2, and so on.</p></figcaption>
      <div className="overflow-x-auto pb-2" tabIndex={0} role="region" aria-label="Score for every host and fam">
        <table className="border-separate border-spacing-0.5 text-xs">
          <thead><tr><td />{plan.hosts.map((h) => <th key={h.hostId} scope="col" className="h-36 w-11 min-w-11 align-bottom font-normal"><span className="mx-auto block max-h-34 rotate-180 truncate text-left [writing-mode:vertical-rl]" title={h.name}>{h.name}</span></th>)}</tr></thead>
          <tbody>
            {plan.fams.map((f) => (
              <tr key={f.groupId}>
                <th scope="row" className="max-w-44 truncate pr-3 text-left font-normal" title={f.name}>{f.name}</th>
                {plan.hosts.map((h) => {
                  const k = pairKey(h.hostId, f.groupId), s = scores.get(k) ?? 0, r = chosen.get(k);
                  return (
                    <td key={h.hostId} title={`${h.name} and ${f.name}: ${s}${r ? `, round ${r}` : ""}`}
                      className={`h-9 rounded-sm text-center ${r ? "font-semibold outline-2 -outline-offset-2 outline-foreground" : ""} ${s ? "" : "text-muted-foreground"}`}
                      style={{ background: `color-mix(in oklab, var(--chart-1) ${Math.round((s / top) * 55)}%, var(--card))` }}>
                      {s}{r ? <span className="block text-[10px] leading-none font-normal">R{r}</span> : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
