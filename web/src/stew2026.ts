// The example dinner: the seating of the STEW 2026 family dinner, used by
// "See the STEW 2026 dinner", the walkthrough, and the example rows beside each
// paste box. Every name is made up, per the privacy rule in CLAUDE.md. The
// fields, table numbers, and seating are the night's.

import type { EventState } from "./event";
import { newEvent, normalizeState } from "./event";
import { placeInGrid } from "./people";
import { careerWords, majorWords } from "./words";

/** Each made-up alum and a line about what they do. */
export const STEW_PEOPLE: [string, string][] = [
  ["Maya Park", "Practicing internist"], ["Jonah Reed", "Internal medicine resident"],
  ["Priya Shah", "Pharmacist, 20+ years"], ["Elena Cruz", "PharmD student"],
  ["Marcus Bell", "Practicing OT"], ["Nina Okafor", "PT aide, aspiring PA in orthopedics"],
  ["Theo Grant", "Aerospace engineering in defense"], ["Omar Haddad", "Semiconductor engineer"],
  ["Ruth Keller", "Nonprofit consulting and education reform"], ["Leo Santos", "Test engineer"],
  ["Hana Sato", "Medical student, after gap years"], ["Grace Moore", "College academic mentor"],
  ["Victor Stone", "Admissions consultant"],
];

/** Each alumni table: its field and who hosts it, one alum or a pair. */
export const STEW_TABLES: [string, string][] = [
  ["Internal medicine", "Maya Park & Jonah Reed"], ["Pharmacy", "Priya Shah & Elena Cruz"], ["OT and PT", "Marcus Bell & Nina Okafor"],
  ["Aerospace engineering", "Theo Grant"], ["Semiconductor engineering", "Omar Haddad"], ["Nonprofit and education", "Ruth Keller"],
  ["Test engineering", "Leo Santos"], ["Medical school", "Hana Sato"], ["Academic mentoring", "Grace Moore"], ["Admissions", "Victor Stone"],
];

/** Each fam: table number, name, majors as written on the night, and who sat with them in rounds 1 and 2. */
export const STEW_FAMS: [string, string, string, string, string][] = [
  ["1", "Fam 6", "PoliSci/Comm/Public Affairs", "Victor Stone", "Ruth Keller"],
  ["2", "Fam 3", "Cog Sci/Math", "Maya Park & Jonah Reed", "Priya Shah & Elena Cruz"],
  ["3", "Fam 5", "Humanities/Sociology", "Grace Moore", "Victor Stone"],
  ["4", "Fam 2", "Engineering + MCBD", "Theo Grant", "Hana Sato"],
  ["5", "Fam 1", "Linguistics/CS/Math", "Omar Haddad", "Leo Santos"],
  ["6", "Fam 4", "Sociology", "Ruth Keller", "Grace Moore"],
  ["7", "Fam 8", "Psych/Data/Math", "Hana Sato", "Marcus Bell & Nina Okafor"],
  ["8", "Fam 7", "Econ/Biz Econ", "Priya Shah & Elena Cruz", "Omar Haddad"],
  ["9", "Fam 9", "Engineering + Psych", "Leo Santos", "Theo Grant"],
  ["10", "Fam 10", "Bio/Chem/Biochem", "Marcus Bell & Nina Okafor", "Maya Park & Jonah Reed"],
];

const about = (who: string) => who.split(" & ").map((n) => STEW_PEOPLE.find(([p]) => p === n)?.[1] ?? "").join("; ");

/** Interest words for an alum or pair, from what they do. */
export const stewInterests = (who: string) => careerWords(about(who));

/** The 2026 seating chart as it was kept in a Google Doc: one row per fam, a column per round. */
export function stewChartGrid(): string[][] {
  return [["Fam Table", "Round 1 (alums)", "Round 2 (alums)"],
    ...STEW_FAMS.map(([n, fam, majors, r1, r2]) => [`Table ${n}\n${fam} (${majors})`, r1.replace(" & ", " + "), r2.replace(" & ", " + ")])];
}

/** The STEW 2026 family dinner, with the seating as it happened kept in place. */
export function stewDinner(): EventState {
  const s = newEvent({
    title: "STEW 2026 Family Dinner", rounds: 2,
    // The night as it ran: admits seated from 5:30 PM, round 1 6:16 to 6:28, a 3-minute changeover,
    // round 2 6:31 to 6:43, then open networking (round 3) until closing at 6:58.
    startTime: "5:30 PM", welcomeMinutes: 43, roundMinutes: 12, switchMinutes: 3, openMinutes: 15,
    hosts: STEW_TABLES.map(([table_label, host_name]) => ({ table_label, host_name, tags: stewInterests(host_name).join("; ") })),
    fams: STEW_FAMS.map(([table_number, fam_label, majors]) => ({ table_number, fam_label, interests: majorWords(majors).join("; ") })),
  });
  normalizeState(s);
  const label = (who: string) => STEW_TABLES.find(([, w]) => w === who)![0];
  for (const [, fam, , r1, r2] of STEW_FAMS) { placeInGrid(s, label(r1), fam, 1); placeInGrid(s, label(r2), fam, 2); }
  return s;
}
