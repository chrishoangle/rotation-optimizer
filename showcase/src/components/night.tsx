"use client";

import { useState } from "react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { FieldError } from "@/components/people";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { roundsHint } from "@/lib/checks";
import { type EventForm, MAX_ROUNDS, roundLimit } from "@/lib/event";

export function Night({ form, values }: { form: UseFormReturn<EventForm>; values: EventForm }) {
  const { errors } = form.formState;
  const { hosts, fams, rounds } = values;
  const most = roundLimit(hosts.length, fams.length);
  return (
    <div className="grid max-w-xl gap-8">
      <div>
        <Label htmlFor="title" className="mb-2">Event name</Label>
        <Input id="title" className="h-12 bg-card text-base" autoComplete="off" aria-invalid={!!errors.title} aria-describedby="title-error" {...form.register("title")} />
        <FieldError id="title-error" message={errors.title?.message} />
      </div>
      <fieldset aria-describedby="rounds-hint">
        <legend className="mb-2 text-sm font-medium">Rounds</legend>
        <div className="grid grid-cols-8 rounded-lg bg-muted p-1">
          {Array.from({ length: MAX_ROUNDS }, (_, k) => k + 1).map((n) => (
            <label key={n} className="grid h-11 cursor-pointer place-items-center rounded-md font-medium tabular-nums transition-colors has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:cursor-not-allowed has-disabled:text-muted-foreground/60">
              <input type="radio" name="rounds" value={n} className="sr-only" checked={rounds === n} disabled={n > most && n !== rounds}
                onChange={() => form.setValue("rounds", n, { shouldValidate: true })} />{n}
            </label>
          ))}
        </div>
        <p id="rounds-hint" className="mt-2 text-sm text-muted-foreground">{roundsHint(hosts.length, fams.length)}</p>
        <FieldError message={errors.rounds?.message} />
      </fieldset>
      <Pairs form={form} hosts={hosts} fams={fams} />
    </div>
  );
}

function Pairs({ form, hosts, fams }: { form: UseFormReturn<EventForm>; hosts: EventForm["hosts"]; fams: EventForm["fams"] }) {
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "rules", keyName: "key" });
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"must" | "never">("must");
  const [hostId, setHost] = useState("");
  const [famId, setFam] = useState("");
  const name = (rows: { id: string; name: string }[], id: string) => rows.find((r) => r.id === id)?.name || "Unnamed";
  const taken = fields.some((f) => f.hostId === hostId && f.famId === famId);
  const pick = "h-11 w-full rounded-lg border border-input bg-card px-3 text-base sm:text-sm";
  return (
    <section>
      <h2 className="text-sm font-medium">Pairs you already know about</h2>
      <p className="mt-1 text-sm text-muted-foreground">Use this for something the interests do not show, like a mentor and student who should meet.</p>
      {fields.length ? (
        <ul className="mt-3 divide-y border-y">
          {fields.map((r, i) => (
            <li key={r.key} className="flex items-center gap-3 py-1">
              <span className="flex-1 py-2">{name(hosts, r.hostId)} <strong className="font-semibold">{r.kind === "must" ? "must meet" : "never meets"}</strong> {name(fams, r.famId)}</span>
              <Button type="button" variant="ghost" className="h-11 px-2 text-muted-foreground" aria-label={`Remove the rule for ${name(hosts, r.hostId)} and ${name(fams, r.famId)}`} onClick={() => remove(i)}>Remove</Button>
            </li>
          ))}
        </ul>
      ) : null}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger render={<Button type="button" variant="outline" className="mt-3 h-12 w-full px-5 text-base sm:w-auto" />}>Add a must meet or never meet</DialogTrigger>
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
    </section>
  );
}
