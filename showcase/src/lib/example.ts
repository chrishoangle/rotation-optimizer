// The dinner behind the project, at the group level only. Every number comes
// from docs/site-data.json, which the Python solver writes and
// tests/test_site_data.py checks.
import site from "../../../docs/site-data.json";
import { makeGroup, makeHost } from "@solver/models";
import type { EventPlan } from "@solver/planning";
import { type EventForm, planFrom } from "./event";

export const meta = site.meta;
export const bottleneck = site.bottleneck;
export const EXAMPLE_TITLE = "The alumni dinner";

const short = (name: string) => name.replace(/ fam$/, "");
const hosts = site.hosts.map((h) => makeHost(h.id, h.theme, h.theme, h.tags));
const fams = site.fams.map((f, i) => makeGroup(f.id, short(f.name), f.interests, { size: f.size, tableNumber: i + 1 }));
const base = { hosts, fams, rounds: site.meta.R };
const seats = (rows: typeof site.hand) => rows.map((a) => ({ round: a.round, hostId: a.host, groupId: a.fam, score: a.score }));

/** The rotation built by hand for the night. */
export const handPlan: EventPlan = planFrom(base, seats(site.hand));

/** The Python solver's schedule, with the bound that proves it. */
export const optimalPlan: EventPlan = {
  ...planFrom(base, seats(site.optimal)),
  objectiveBound: site.meta.objective_bound,
  runtimeS: site.meta.runtime_s,
};

export const exampleForm: EventForm = {
  title: EXAMPLE_TITLE,
  rounds: site.meta.R,
  hosts: hosts.map((h) => ({ id: h.hostId, name: h.name, tags: h.tags.join(", ") })),
  fams: fams.map((f) => ({ id: f.groupId, name: f.name, tags: f.interests.join(", ") })),
  rules: [],
};

export const blankForm: EventForm = {
  title: "My event",
  rounds: 2,
  hosts: [1, 2, 3].map((n) => ({ id: `h${n}`, name: "", tags: "" })),
  fams: [1, 2, 3].map((n) => ({ id: `f${n}`, name: "", tags: "" })),
  rules: [],
};
