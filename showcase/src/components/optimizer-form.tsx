"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "motion/react";
import { useForm, useWatch, type FieldErrors } from "react-hook-form";
import { Night } from "@/components/night";
import { type Kind, People } from "@/components/people";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { type NearMiss, closeWords, listWords, oneSpelling, sharesAWord, unmatched } from "@/lib/checks";
import { type EventForm, TIME_LIMIT_S, eventSchema, roundLimit } from "@/lib/event";
import { blankForm, exampleForm } from "@/lib/example";
import { startSolve } from "@/lib/solve";
import { STEPS, type Step, openStep, useStep } from "@/lib/step";
import { readDraft, saveDraft, saveSolved, useHydrated } from "@/lib/store";
import { cn } from "@/lib/utils";

const HEADINGS: Record<Step, { label: string; title: string; text?: string }> = {
  hosts: { label: "Hosts", title: "Who is hosting?", text: "Add each host table and what they can talk about." },
  fams: { label: "Fams", title: "Which groups are seated?", text: "A fam is a group of students who stay at one table. They match a host who uses the same word." },
  night: { label: "The night", title: "How does the night run?" },
};
const same = (a: EventForm, b: EventForm) => JSON.stringify(a) === JSON.stringify(b);

export function OptimizerPage() {
  const ready = useHydrated();
  const draft = ready ? readDraft() : null;
  const [first, setFirst] = useState<EventForm | null>();
  // The page is built with the example in it. Only a visitor with a saved draft gets a new form, once.
  if (ready && first === undefined) setFirst(draft);
  return <OptimizerForm key={first ? "draft" : "example"} ready={ready && first !== undefined} initial={first ?? exampleForm} />;
}

function OptimizerForm({ initial, ready }: { initial: EventForm; ready: boolean }) {
  const router = useRouter();
  const step = useStep();
  // Checked while typing and on Continue, not on leaving a box: an error that appears then
  // moves the button being pressed, and the press is lost.
  const form = useForm<EventForm>({ resolver: zodResolver(eventSchema), defaultValues: initial, mode: "onChange" });
  const values = useWatch({ control: form.control }) as EventForm;
  const [open, setOpen] = useState<string | null>();
  const [target, setTarget] = useState<{ id: string } | null>(null);
  const [problem, setProblem] = useState<{ at: Step; text?: string } | null>(null);
  const [cleared, setCleared] = useState<EventForm | null>(null);
  const [running, setRunning] = useState(false);
  const job = useRef<{ cancel: () => void } | null>(null);

  useEffect(() => () => job.current?.cancel(), []);
  // Not before the saved draft has been read, or the example would overwrite it.
  useEffect(() => { if (ready) saveDraft(same(values, exampleForm) ? null : values); }, [values, ready]);
  useEffect(() => { if (target) document.getElementById(target.id)?.focus(); }, [target]);

  const misses = closeWords(values);
  // Back can change the step without going through `go`, so a problem counts only where it came up.
  const shown = problem?.at === step ? problem : null;
  const noMatch = !!shown && shown.text === undefined;

  const go = (to: Step, focus?: string) => {
    openStep(to);
    setProblem(null);
    setOpen(undefined);
    if (!focus) window.scrollTo(0, 0);
    setTarget({ id: focus ?? "step-title" });
  };
  const openRow = (id: string | null, focus?: string) => { setOpen(id); if (focus) setTarget({ id: focus }); };
  const load = (v: EventForm) => { form.reset(v); setCleared(same(values, exampleForm) || same(v, exampleForm) && same(values, blankForm) ? null : values); go("hosts"); };
  const setRows = (kind: Kind, rows: EventForm[Kind]) => {
    form.setValue(kind, rows);
    form.clearErrors(kind);
    const v = form.getValues();
    const ids = new Set(rows.map((r) => r.id));
    form.setValue("rules", v.rules.filter((r) => ids.has(kind === "hosts" ? r.hostId : r.famId)));
    form.setValue("rounds", Math.min(v.rounds, roundLimit(v.hosts.length, v.fams.length)));
  };
  const fixSpelling = (miss: NearMiss) => {
    const fixed = oneSpelling(form.getValues(), miss);
    for (const kind of ["hosts", "fams"] as const) fixed[kind].forEach((r, i) => form.setValue(`${kind}.${i}.tags`, r.tags));
  };

  /** Opens the step and row that hold the first problem. */
  const showErrors = (bad: FieldErrors<EventForm>) => {
    const kind = (["hosts", "fams"] as const).find((k) => bad[k]);
    if (!kind) return go("night", bad.title ? "title" : undefined);
    const i = form.getValues(kind).findIndex((_, n) => bad[kind]?.[n]);
    go(kind, `${kind}-${i}-${bad[kind]?.[i]?.name ? "name" : "tags"}`);
    setOpen(form.getValues(`${kind}.${i}.id`));
  };
  const next = async () => {
    if (step === "night") return;
    // Errors are read from the form itself: this render's copy is from before the check.
    if (await form.trigger(step)) go(STEPS[STEPS.indexOf(step) + 1]);
    else showErrors({ [step]: form.control._formState.errors[step] });
  };
  const run = async (v: EventForm) => {
    setProblem(null);
    if (!sharesAWord(v)) {
      setProblem({ at: step });
      window.scrollTo(0, 0);
      setTarget({ id: "step-title" });
      return;
    }
    setRunning(true);
    const started = startSolve(v);
    job.current = started;
    try {
      const plan = await started.done;
      saveSolved({ form: v, plan });
      router.push("/results/");
    } catch (err) {
      setProblem({ at: step, text: err instanceof Error ? err.message : "Something went wrong. Try again." });
      setRunning(false);
    }
  };
  const solve = () => { void form.handleSubmit(run, showErrors)(); };

  const h = HEADINGS[step], at = STEPS.indexOf(step);
  const big = "h-12 px-5 text-base";
  const solveLabel = running ? "Solving" : "Find the best rotation";
  // The main button of each step submits, so Enter in a field does the same thing.
  const main = (className: string) => (
    <Button type="submit" className={cn(big, className)} disabled={running}>{step === "night" ? solveLabel : step === "hosts" ? "Continue to fams" : "Continue to the night"}</Button>
  );

  return (
    <form noValidate className="pt-5 sm:pt-9" onSubmit={(e) => { e.preventDefault(); if (step === "night") solve(); else void next(); }}>
      <nav aria-label="Planning steps">
        <ol className="grid grid-cols-3 gap-1.5">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button type="button" aria-current={s === step ? "step" : undefined} onClick={() => go(s)}
                className={cn("min-h-11 w-full border-t-3 pt-2 text-left text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", i <= at && "border-primary", s === step && "font-semibold text-foreground")}>
                {HEADINGS[s].label}{i < at ? ", done" : ""}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div key={`${step}-${noMatch}`} className={cn(target && "animate-in duration-200 fade-in motion-reduce:animate-none")}>
        <div className="pt-6 pb-6 sm:pt-9">
          <h1 id="step-title" tabIndex={-1} className="text-3xl font-semibold tracking-tight outline-none sm:text-4xl">{noMatch ? "No host and fam share a word yet" : h.title}</h1>
          <p className="mt-2 max-w-[60ch] text-muted-foreground empty:hidden">{noMatch ? "Every plan would score 0, so there is nothing to compare. Hosts and fams match only when the word is the same." : h.text}</p>
        </div>

        {noMatch ? (
          <NoMatch values={values} misses={misses} onFix={(m) => { fixSpelling(m); go("night"); }} onCheck={go} />
        ) : (
          <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_260px]">
            <div className="min-w-0">
              {step === "hosts" ? <Saved values={values} cleared={cleared} onLoad={load} onUndo={() => { if (cleared) { form.reset(cleared); setCleared(null); setOpen(undefined); } }} /> : null}
              {step === "night" ? <Night form={form} values={values} /> : (
                <People key={step} form={form} kind={step} values={values} misses={misses} open={open} setOpen={openRow} setRows={setRows} fixSpelling={fixSpelling} />
              )}
              {shown ? <Alert variant="destructive" className="mt-6"><AlertTitle>No rotation fits these settings</AlertTitle><AlertDescription className="whitespace-pre-line">{shown.text}</AlertDescription></Alert> : null}
            </div>
            <aside className={cn("lg:sticky lg:top-6", step !== "night" && "hidden lg:block")}>
              <SoFar values={values} />
              <div className="mt-5 hidden gap-3 lg:grid">
                {main("w-full")}
                {step === "night" ? null : <Button type="button" variant="outline" className={big} disabled={running} onClick={solve}>{solveLabel}</Button>}
                <p className="text-sm text-muted-foreground">The solver runs on your device and stops after {TIME_LIMIT_S} seconds.</p>
              </div>
            </aside>
          </div>
        )}
      </div>

      {noMatch ? null : (
        <div className="sticky bottom-0 z-10 -mx-4 mt-8 flex gap-2.5 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6 lg:hidden">
          {at ? <Button type="button" variant="outline" className={big} onClick={() => go(STEPS[at - 1])}>Back</Button> : null}
          {main("flex-1")}
        </div>
      )}
      <AnimatePresence>
        {running ? <Running hosts={values.hosts.length} fams={values.fams.length} onCancel={() => { job.current?.cancel(); setRunning(false); }} /> : null}
      </AnimatePresence>
    </form>
  );
}

/** Says whose dinner is on screen, and how to start another without losing it. */
function Saved({ values, cleared, onLoad, onUndo }: { values: EventForm; cleared: EventForm | null; onLoad: (v: EventForm) => void; onUndo: () => void }) {
  const link = "h-11 px-0 text-base text-primary underline underline-offset-4 hover:bg-transparent hover:text-foreground";
  const button = (label: string, onClick: () => void) => <Button type="button" variant="ghost" className={link} onClick={onClick}>{label}</Button>;
  const example = same(values, exampleForm);
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-5 text-muted-foreground">
      <span role="status">{example ? "Showing the example dinner" : same(values, blankForm) ? "A blank dinner" : "Saved in this browser as you type"}</span>
      {cleared ? button("Undo", onUndo) : null}
      {example ? button("Clear and start mine", () => onLoad(blankForm)) : <>
        {same(values, blankForm) ? null : button("Start over", () => onLoad(blankForm))}
        {button("Load the example", () => onLoad(exampleForm))}
      </>}
    </div>
  );
}

function SoFar({ values }: { values: EventForm }) {
  const { hosts, fams, rounds } = values;
  const alone = unmatched(values);
  const say = (names: string[], other: string) => {
    const some = names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} more`] : names;
    return `${listWords(some)} ${names.length === 1 ? "shares" : "share"} no word with any ${other}.`;
  };
  return (
    <section>
      <h2 className="hidden text-lg font-semibold lg:block">Your dinner so far</h2>
      <p className="text-lg leading-snug lg:mt-3">{hosts.length} hosts, {fams.length} fams, and {rounds} round{rounds === 1 ? " makes" : "s make"} <strong className="font-semibold">{Math.min(hosts.length, fams.length) * rounds} conversations</strong>.</p>
      <div className="mt-3 grid gap-2 text-muted-foreground">
        {!alone.hosts.length && !alone.fams.length ? <p>Every host shares a word with at least one fam, and every fam with a host.</p> : <>
          {alone.hosts.length ? <p>{say(alone.hosts, "fam")}</p> : null}
          {alone.fams.length ? <p>{say(alone.fams, "host")}</p> : null}
        </>}
      </div>
    </section>
  );
}

function NoMatch({ values, misses, onFix, onCheck }: { values: EventForm; misses: NearMiss[]; onFix: (m: NearMiss) => void; onCheck: (s: Step) => void }) {
  const say = (kind: Kind, word: string) => {
    const n = values[kind].filter((r) => r.tags.toLowerCase().split(/[,;\n]/).some((t) => t.trim() === word)).length;
    return n ? `${n} ${n === 1 ? kind.slice(0, -1) : kind}` : null;
  };
  return (
    <div className="grid max-w-xl gap-6">
      {misses.slice(0, 5).map((m) => (
        <section key={m.suggestion} className="rounded-xl bg-warn-soft p-5">
          <h2 className="font-semibold text-warn">These look like the same word</h2>
          <ul className="my-4 grid gap-1">
            {m.spellings.map((s) => <li key={s}><strong>{s}</strong><span className="text-muted-foreground">, listed by {[say("hosts", s), say("fams", s)].filter(Boolean).join(" and ")}</span></li>)}
          </ul>
          <Button type="button" variant="outline" className="h-12 px-5 text-base" onClick={() => onFix(m)}>Use {m.suggestion} everywhere</Button>
        </section>
      ))}
      <div className="flex gap-2.5">
        <Button type="button" variant="outline" className="h-12 flex-1 px-3 text-base" onClick={() => onCheck("hosts")}>Check the hosts</Button>
        <Button type="button" variant="outline" className="h-12 flex-1 px-3 text-base" onClick={() => onCheck("fams")}>Check the fams</Button>
      </div>
    </div>
  );
}

/** Shown only while the worker is really running, and only once that has taken 0.3 seconds. */
function Running({ hosts, fams, onCancel }: { hosts: number; fams: number; onCancel: () => void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => { const t = setInterval(() => setSeconds((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  return (
    <motion.div role="status" className="fixed inset-0 z-40 grid place-items-center bg-background/85 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.15, delay: 0.3 }}>
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 text-center">
        <p className="font-semibold">Comparing rotations for {hosts} hosts and {fams} fams</p>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums" aria-hidden>{seconds} of {TIME_LIMIT_S} seconds at most</p>
        <Button type="button" variant="outline" className="mt-5 h-11 px-4" onClick={onCancel}>Stop</Button>
      </div>
    </motion.div>
  );
}
