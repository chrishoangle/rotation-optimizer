"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Controller, useFieldArray, useForm, useWatch, type FieldErrors, type UseFormReturn } from "react-hook-form";
import { PageTitle } from "@/components/page-title";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShimmerButton } from "@/components/ui/shimmer-button";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { type EventForm, MAX_TABLES, TIME_LIMIT_S, eventSchema, roundLimit } from "@/lib/event";
import { closeWords, roundsHint, sharesAWord } from "@/lib/checks";
import { blankForm, exampleForm } from "@/lib/example";
import { startSolve } from "@/lib/solve";
import { saveSolved, useSolved } from "@/lib/store";

export function OptimizerPage() {
  const solved = useSolved();
  // Remounts once when the visitor's last event has been read from this tab.
  return <OptimizerForm key={solved ? "saved" : "example"} initial={solved?.form ?? exampleForm} />;
}

function OptimizerForm({ initial }: { initial: EventForm }) {
  const router = useRouter();
  const form = useForm<EventForm>({ resolver: zodResolver(eventSchema), defaultValues: initial, mode: "onTouched" });
  const [tab, setTab] = useState("hosts");
  const [problem, setProblem] = useState<{ title: string; text: string } | null>(null);
  const [running, setRunning] = useState(false);
  const job = useRef<{ cancel: () => void } | null>(null);
  useEffect(() => () => job.current?.cancel(), []);

  const { errors } = form.formState;
  const [hosts, fams, rounds] = useWatch({ control: form.control, name: ["hosts", "fams", "rounds"] });
  const most = roundLimit(hosts.length, fams.length);

  const load = (v: EventForm) => { form.reset(v); setProblem(null); setTab("hosts"); };
  const solve = async (values: EventForm) => {
    setProblem(null);
    if (!sharesAWord(values)) {
      const close = closeWords(values).map((m) => `${m.spellings.join(" and ")} look like the same word. Spell them the same way.`);
      setProblem({ title: "No host and fam share a word yet", text: ["Every plan would score 0, so there is nothing to compare. Hosts and fams match only when the word is the same.", ...close].join("\n") });
      return;
    }
    setRunning(true);
    const run = startSolve(values);
    job.current = run;
    try {
      const plan = await run.done;
      saveSolved({ form: values, plan });
      router.push("/results/");
    } catch (err) {
      setProblem({ title: "No rotation fits these settings", text: err instanceof Error ? err.message : "Something went wrong. Try again." });
      setRunning(false);
    }
  };
  // Opens the tab that holds the first problem. A bad title or round count is visible already.
  const showProblem = (bad: FieldErrors<EventForm>) => { if (bad.hosts) setTab("hosts"); else if (bad.fams) setTab("fams"); };

  return (
    <form onSubmit={(e) => { void form.handleSubmit(solve, showProblem)(e); }} noValidate>
      <PageTitle title="Set up the rotation" actions={<>
        <Button type="button" variant="outline" className="h-11 px-4" onClick={() => load(exampleForm)}>Load the example</Button>
        <Button type="button" variant="outline" className="h-11 px-4" onClick={() => load(blankForm)}>Start blank</Button>
      </>}>
        <p>List who hosts and which student groups, called fams, stay seated. Hosts and fams match when they use the same word.</p>
      </PageTitle>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardContent>
            <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
              <TabsList className="mb-4 h-11!">
                <TabsTrigger value="hosts" className="px-3">Hosts ({hosts.length})</TabsTrigger>
                <TabsTrigger value="fams" className="px-3">Fams ({fams.length})</TabsTrigger>
                <TabsTrigger value="rules" className="px-3">Rules</TabsTrigger>
              </TabsList>
              <TabsContent value="hosts"><People form={form} kind="hosts" /></TabsContent>
              <TabsContent value="fams"><People form={form} kind="fams" /></TabsContent>
              <TabsContent value="rules"><Rules form={form} /></TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card className="lg:sticky lg:top-6">
          <CardHeader><CardTitle>The night</CardTitle></CardHeader>
          <CardContent className="grid gap-6">
            <div className="grid gap-2">
              <Label htmlFor="title">Event name</Label>
              <Input id="title" className="h-11" aria-invalid={!!errors.title} aria-describedby="title-error" {...form.register("title")} />
              <FieldError id="title-error" message={errors.title?.message} />
            </div>
            <div className="grid gap-3">
              <div className="flex items-baseline justify-between"><Label id="rounds-label">Rounds</Label><output className="text-2xl font-semibold tabular-nums" data-testid="rounds">{rounds}</output></div>
              <Controller control={form.control} name="rounds" render={({ field }) => (
                <Slider aria-labelledby="rounds-label" className="py-3" min={1} max={Math.max(most, field.value)} step={1} value={[field.value]}
                  onValueChange={(v) => field.onChange(Array.isArray(v) ? v[0] : v)} />
              )} />
              <p className="text-sm text-muted-foreground">{roundsHint(hosts.length, fams.length)}</p>
              <FieldError message={errors.rounds?.message} />
            </div>
            <ShimmerButton type="submit" disabled={running} borderRadius="10px" background="#0f766e" className="h-12 w-full text-base font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-70">
              {running ? "Solving" : "Find the best rotation"}
            </ShimmerButton>
            <p className="text-sm text-muted-foreground">The solver runs on your device and stops after {TIME_LIMIT_S} seconds.</p>
          </CardContent>
        </Card>
      </div>

      {problem ? (
        <Alert variant="destructive" className="mt-6"><AlertTitle>{problem.title}</AlertTitle><AlertDescription className="whitespace-pre-line">{problem.text}</AlertDescription></Alert>
      ) : null}
      <AnimatePresence>
        {running ? <Running hosts={hosts.length} fams={fams.length} onCancel={() => { job.current?.cancel(); setRunning(false); }} /> : null}
      </AnimatePresence>
    </form>
  );
}

function FieldError({ id, message }: { id?: string; message?: string }) {
  return message ? <p id={id} role="alert" className="text-sm text-destructive">{message}</p> : null;
}

const COPY = {
  hosts: { one: "host", name: "Host or table name", tags: "Fields they can talk about", prefix: "h", example: "pharmacy, healthcare" },
  fams: { one: "fam", name: "Fam name", tags: "Interests", prefix: "f", example: "biology, pre-med" },
} as const;

function People({ form, kind }: { form: UseFormReturn<EventForm>; kind: "hosts" | "fams" }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: kind, keyName: "key" });
  const c = COPY[kind];
  const errors = form.formState.errors[kind];
  const drop = (i: number) => {
    const id = form.getValues(`${kind}.${i}.id`);
    remove(i);
    form.setValue("rules", form.getValues("rules").filter((r) => (kind === "hosts" ? r.hostId : r.famId) !== id));
    const v = form.getValues();
    const most = roundLimit(v.hosts.length, v.fams.length);
    if (v.rounds > most) form.setValue("rounds", most);
  };
  return (
    <div>
      <div aria-hidden className="hidden grid-cols-[1fr_1.7fr_44px] gap-3 pb-2 text-sm text-muted-foreground sm:grid"><span>{c.name}</span><span>{c.tags}, separated by commas</span></div>
      <ul className="grid gap-4 sm:gap-2">
        {fields.map((f, i) => {
          const err = errors?.[i];
          return (
            <li key={f.key} className="grid grid-cols-[1fr_44px] items-start gap-2 sm:grid-cols-[1fr_1.7fr_44px] sm:gap-3">
              <div>
                <Input className="h-11" placeholder={c.name} aria-label={`${c.name}, row ${i + 1}`} aria-invalid={!!err?.name} aria-describedby={err?.name ? `${kind}-${i}-error` : undefined} {...form.register(`${kind}.${i}.name`)} />
                <FieldError id={`${kind}-${i}-error`} message={err?.name?.message} />
              </div>
              <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">
                <Input className="h-11" placeholder={c.example} aria-label={`${c.tags}, row ${i + 1}`} aria-invalid={!!err?.tags} {...form.register(`${kind}.${i}.tags`)} />
                <FieldError message={err?.tags?.message} />
              </div>
              <Button type="button" variant="ghost" size="icon" className="size-11 text-muted-foreground" disabled={fields.length <= 2} aria-label={`Remove ${c.one} ${i + 1}`} onClick={() => drop(i)}><Trash2 aria-hidden /></Button>
            </li>
          );
        })}
      </ul>
      <Button type="button" variant="outline" className="mt-4 h-11 px-4" disabled={fields.length >= MAX_TABLES}
        onClick={() => append({ id: `${c.prefix}-${crypto.randomUUID()}`, name: "", tags: "" })}><Plus aria-hidden />Add a {c.one}</Button>
    </div>
  );
}

function Rules({ form }: { form: UseFormReturn<EventForm> }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "rules", keyName: "key" });
  const [hosts, fams] = useWatch({ control: form.control, name: ["hosts", "fams"] });
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"must" | "never">("must");
  const [hostId, setHost] = useState("");
  const [famId, setFam] = useState("");
  const name = (rows: { id: string; name: string }[], id: string) => rows.find((r) => r.id === id)?.name || "Unnamed";
  const taken = fields.some((f) => f.hostId === hostId && f.famId === famId);
  const pick = "h-11 w-full rounded-lg border border-input bg-card px-3 text-base sm:text-sm";
  return (
    <div>
      <p className="max-w-[60ch] text-muted-foreground">Use a rule when you know something the interests do not show, like a mentor and student who should meet.</p>
      {fields.length ? (
        <ul className="mt-4 divide-y rounded-lg border">
          {fields.map((r, i) => (
            <li key={r.key} className="flex items-center gap-3 py-1 pr-1 pl-4">
              <span className="flex-1 py-2">{name(hosts, r.hostId)} <Badge variant="secondary" className="mx-1">{r.kind === "must" ? "must meet" : "never meets"}</Badge> {name(fams, r.famId)}</span>
              <Button type="button" variant="ghost" size="icon" className="size-11" aria-label={`Remove rule ${i + 1}`} onClick={() => remove(i)}><X aria-hidden /></Button>
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 rounded-lg border border-dashed p-5 text-muted-foreground">No rules yet. The solver is free to choose every pairing.</p>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button type="button" variant="outline" className="mt-4 h-11 px-4" />}><Plus aria-hidden />Add a rule</DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>Add a pairing rule</DialogTitle><DialogDescription>The solver keeps every rule, even when it lowers the score.</DialogDescription></DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2"><Label htmlFor="rule-host">Host</Label><select id="rule-host" className={pick} value={hostId} onChange={(e) => setHost(e.target.value)}><option value="">Choose a host</option>{hosts.map((h) => <option key={h.id} value={h.id}>{h.name || "Unnamed"}</option>)}</select></div>
            <div className="grid gap-2"><Label htmlFor="rule-kind">Rule</Label><select id="rule-kind" className={pick} value={kind} onChange={(e) => setKind(e.target.value as "must" | "never")}><option value="must">must meet</option><option value="never">never meets</option></select></div>
            <div className="grid gap-2"><Label htmlFor="rule-fam">Fam</Label><select id="rule-fam" className={pick} value={famId} onChange={(e) => setFam(e.target.value)}><option value="">Choose a fam</option>{fams.map((f) => <option key={f.id} value={f.id}>{f.name || "Unnamed"}</option>)}</select></div>
            {taken ? <p role="alert" className="text-sm text-destructive">This pair already has a rule.</p> : null}
          </div>
          <DialogFooter>
            <Button type="button" className="h-11 px-4" disabled={!hostId || !famId || taken} onClick={() => { append({ kind, hostId, famId }); setHost(""); setFam(""); setOpen(false); }}>Add rule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Shown only while the worker is really running. Small events finish before it is noticed. */
function Running({ hosts, fams, onCancel }: { hosts: number; fams: number; onCancel: () => void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => { const t = setInterval(() => setSeconds((s) => s + 1), 1000); return () => clearInterval(t); }, []);
  const n = Math.min(Math.max(hosts, fams), 10);
  return (
    <motion.div role="status" className="fixed inset-0 z-40 grid place-items-center bg-background/85 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
      <div className="w-full max-w-sm rounded-xl border bg-card p-6 text-center">
        <div aria-hidden className="mx-auto mb-5 flex justify-center gap-2">
          {Array.from({ length: n }, (_, i) => (
            <motion.span key={i} className="size-3 rounded-full bg-primary" animate={{ y: [0, -10, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.08 }} />
          ))}
        </div>
        <p className="font-semibold">Comparing rotations for {hosts} hosts and {fams} fams</p>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums" aria-hidden>{seconds} of {TIME_LIMIT_S} seconds at most</p>
        <Button type="button" variant="outline" className="mt-5 h-11 px-4" onClick={onCancel}>Stop</Button>
      </div>
    </motion.div>
  );
}
