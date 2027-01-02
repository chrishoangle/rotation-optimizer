// Carries a dinner from this page to the full planner, in the planner's own
// event format. It travels after the "#" of the link, which browsers never
// send to a server. The planner reads it and asks before replacing an event.
import { type EventState, fingerprint, newEvent, normalizeState, saveEvent } from "@solver/event";
import { splitTags } from "./event";
import { exampleForm } from "./example";
import { PLANNER } from "./links";
import type { Solved } from "./store";

// The planner reads "Ann Lee & Bo Kim" as two alumni who share a table. That is
// right for people, but the example's tables are named for fields, like "Therapy & Rehab".
const exampleTables = new Set(exampleForm.hosts.map((h) => h.name));
const tableName = (name: string) => (exampleTables.has(name) ? name.replaceAll(" & ", ", ") : name);

export function toPlannerEvent({ form, plan }: Solved): EventState {
  const host = new Map(form.hosts.map((h) => [h.id, tableName(h.name)])), fam = new Map(form.fams.map((f) => [f.id, f.name]));
  const event = newEvent({
    title: form.title, rounds: form.rounds,
    plan: { ...plan, hosts: plan.hosts.map((h) => ({ ...h, name: tableName(h.name), theme: tableName(h.theme) })) },
    hosts: form.hosts.map((h) => ({ host_id: h.id, table_label: tableName(h.name), host_name: "", tags: splitTags(h.tags).join("; ") })),
    fams: form.fams.map((f, i) => ({ fam_id: f.id, table_number: String(i + 1), fam_label: f.name, interests: splitTags(f.tags).join("; ") })),
    rules: form.rules.map((r) => ({ rule: `${r.kind} meet`, host_table: host.get(r.hostId) ?? "", fam: fam.get(r.famId) ?? "", rounds: "" })),
  });
  normalizeState(event);
  // Says the plan belongs to these lists, so the planner does not ask for a new solve.
  event.planInputs = fingerprint(event);
  return event;
}

/** The same encoding as encodeText in web/src/share.ts, which also loads a QR code library. */
export async function plannerLink(solved: Solved): Promise<string> {
  const packed = new Blob([saveEvent(toPlannerEvent(solved))]).stream().pipeThrough(new CompressionStream("deflate-raw"));
  let text = "";
  for (const b of new Uint8Array(await new Response(packed).arrayBuffer())) text += String.fromCharCode(b);
  return `${PLANNER}#take=${btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;
}
