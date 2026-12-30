"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, XAxis, YAxis } from "recharts";
import { pairKey, scoreMatrix } from "@solver/models";
import type { EventPlan } from "@solver/planning";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { famTotal, median } from "@/lib/event";

const config = { total: { label: "Total score", color: "var(--chart-1)" } } satisfies ChartConfig;

export function FamTotals({ plan }: { plan: EventPlan }) {
  const data = plan.fams.map((f) => ({ fam: f.name, total: famTotal(plan, f.groupId) })).sort((a, b) => b.total - a.total);
  const mid = median(data.map((d) => d.total));
  return (
    <figure>
      <figcaption className="mb-4"><h3 className="text-lg font-semibold">How well each fam did</h3><p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">Total score over the night. The line marks the median, {mid}. The best total can still leave one fam with weak matches.</p></figcaption>
      <ChartContainer config={config} className="aspect-auto w-full" style={{ height: data.length * 38 + 34 }}>
        <BarChart data={data} layout="vertical" margin={{ left: 0, right: 36, top: 4, bottom: 0 }} accessibilityLayer>
          <CartesianGrid horizontal={false} />
          <XAxis type="number" tickLine={false} axisLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="fam" width={176} tickLine={false} axisLine={false} interval={0} />
          <ChartTooltip cursor={{ fill: "var(--muted)" }} content={<ChartTooltipContent />} />
          <Bar dataKey="total" fill="var(--color-total)" radius={[0, 4, 4, 0]} barSize={16} isAnimationActive={false}><LabelList dataKey="total" position="right" className="fill-foreground tabular-nums" /></Bar>
          <ReferenceLine x={mid} stroke="var(--foreground)" strokeOpacity={0.6} />
        </BarChart>
      </ChartContainer>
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
