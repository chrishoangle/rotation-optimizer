"use client";

import { useState } from "react";
import { ChevronRight, Plus } from "lucide-react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { type NearMiss, rowMisses } from "@/lib/checks";
import { type EventForm, MAX_TABLES, splitTags } from "@/lib/event";
import { type PastedRow, readList } from "@/lib/paste";
import { cn } from "@/lib/utils";

export type Kind = "hosts" | "fams";
type Row = EventForm["hosts"][number];

export const COPY = {
  hosts: { one: "host", many: "hosts", other: "fam", name: "Host or table name", tags: "Fields", example: "pharmacy, healthcare" },
  fams: { one: "fam", many: "fams", other: "host", name: "Fam name", tags: "Interests", example: "biology, pre-med" },
} as const;

const newRow = (kind: Kind, r: PastedRow = { name: "", tags: "" }): Row => ({ id: `${kind[0]}-${crypto.randomUUID()}`, ...r });

export function FieldError({ id, message }: { id?: string; message?: string }) {
  return message ? <p id={id} role="alert" className="mt-1 text-sm text-destructive">{message}</p> : null;
}

/** The list of hosts or fams. On a phone one row is open at a time; on a laptop every row is. */
export function People({ form, kind, values, misses, open, setOpen, setRows, fixSpelling }: {
  form: UseFormReturn<EventForm>; kind: Kind; values: EventForm; misses: NearMiss[];
  open: string | null | undefined; setOpen: (id: string | null, focus?: string) => void;
  setRows: (kind: Kind, rows: Row[]) => void; fixSpelling: (miss: NearMiss) => void;
}) {
  const { fields } = useFieldArray({ control: form.control, name: kind, keyName: "key" });
  const c = COPY[kind];
  const rows = values[kind];
  const { errors } = form.formState;
  const add = () => {
    const row = newRow(kind);
    setRows(kind, [...rows, row]);
    setOpen(row.id, `${kind}-${rows.length}-name`);
  };
  const addButton = (className: string) => (
    <Button type="button" variant="outline" className={cn("h-12 px-5 text-base", className)} disabled={rows.length >= MAX_TABLES} onClick={add}><Plus aria-hidden />Add a {c.one}</Button>
  );
  // `register` fills a box only once scripts run. `defaultValue` puts the text in the page as built.
  return (
    <div>
      <div className="mb-5 flex gap-2">
        {addButton("flex-1 sm:hidden")}
        <PasteList kind={kind} rows={rows} setRows={setRows} />
      </div>
      <div aria-hidden className="hidden grid-cols-[2fr_3fr_5rem] gap-3 pb-2 text-sm text-muted-foreground sm:grid"><span>{c.name}</span><span>{c.tags}, separated by commas</span></div>
      <ul aria-label={c.many === "hosts" ? "Hosts" : "Fams"} className="divide-y border-y">
        {fields.map((f, i) => {
          const row = rows[i] ?? f, err = errors[kind]?.[i], at = `${kind}-${i}`;
          const isOpen = open === undefined ? i === 0 : open === row.id;
          const empty = !splitTags(row.tags).length;
          const close = rowMisses(values, misses, kind, i);
          return (
            <li key={f.key}>
              <button type="button" aria-expanded={false} className={cn("flex w-full items-center gap-3 py-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:hidden", isOpen && "hidden")} onClick={() => setOpen(row.id, `${at}-name`)}>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium break-words">{row.name || `Unnamed ${c.one}`}</span>
                  <span className={cn("block text-sm break-words text-muted-foreground", (empty || close.length > 0 || err) && "text-warn")}>
                    {err ? "Needs a fix" : close.length ? `Check the spelling of ${close[0].word}` : empty ? `No ${c.tags.toLowerCase()} yet` : splitTags(row.tags).join(", ")}
                  </span>
                </span>
                <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              </button>
              <div className={cn("grid gap-3 py-4 sm:grid-cols-[2fr_3fr_5rem] sm:items-start sm:py-2", !isOpen && "hidden sm:grid")}>
                <div>
                  <label htmlFor={`${at}-name`} className="mb-1.5 block text-sm font-medium sm:sr-only">{c.name}<span className="sr-only">, row {i + 1}</span></label>
                  <Input id={`${at}-name`} className="h-12 bg-card text-base sm:h-11 sm:text-sm" autoComplete="off" aria-invalid={!!err?.name} aria-describedby={err?.name ? `${at}-error` : undefined} defaultValue={f.name} {...form.register(`${kind}.${i}.name`)} />
                  <FieldError id={`${at}-error`} message={err?.name?.message} />
                </div>
                <div>
                  <label htmlFor={`${at}-tags`} className="mb-1.5 block text-sm font-medium sm:sr-only">{c.tags}, separated by commas<span className="sr-only">, row {i + 1}</span></label>
                  <Textarea id={`${at}-tags`} rows={2} className={cn("min-h-11 resize-none bg-card", close.length && "border-warn")} placeholder={c.example} aria-invalid={!!err?.tags} aria-describedby={`${at}-note`} defaultValue={f.tags} {...form.register(`${kind}.${i}.tags`)} />
                  <FieldError message={err?.tags?.message} />
                  <div id={`${at}-note`} role="status">
                    {close.map((m) => (
                      <div key={m.word} className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-warn-soft p-3 text-sm text-warn">
                        <p><strong>{m.word}</strong> matches no {c.other}. {m.count === 1 ? `One ${c.other} says` : `${m.count} ${c.other}s say`} <strong>{m.other}</strong>.</p>
                        <Button type="button" variant="outline" className="h-11 px-4 text-foreground" onClick={() => fixSpelling({ spellings: m.spellings, suggestion: m.other })}>Use {m.other}</Button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-between">
                  <Button type="button" variant="outline" className="h-11 px-4 sm:hidden" onClick={() => setOpen(null)}>Done</Button>
                  <Button type="button" variant="ghost" className="h-11 px-2 text-muted-foreground" disabled={rows.length <= 2} aria-label={`Remove ${row.name || `${c.one} ${i + 1}`}`}
                    onClick={() => { setRows(kind, rows.filter((r) => r.id !== row.id)); setOpen(null, "step-title"); }}>Remove</Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {addButton("mt-5 hidden sm:inline-flex")}
    </div>
  );
}

function PasteList({ kind, rows, setRows }: { kind: Kind; rows: Row[]; setRows: (kind: Kind, rows: Row[]) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const c = COPY[kind];
  const found = readList(text);
  const kept = rows.filter((r) => r.name.trim() || r.tags.trim());
  const use = (next: Row[]) => { setRows(kind, next); setText(""); setOpen(false); };
  const fresh = () => found.map((r) => newRow(kind, r));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" variant="outline" className="h-12 flex-1 px-5 text-base sm:flex-none" />}>Paste a list</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Paste your {c.many}</DialogTitle>
          <DialogDescription>Copy two columns from a spreadsheet, or write one {c.one} per line with a colon after the name. Leave out student names and contact details.</DialogDescription>
        </DialogHeader>
        <label htmlFor="paste" className="sr-only">Your {c.many}</label>
        <Textarea id="paste" rows={7} className="max-h-[40vh] min-h-40" placeholder={kind === "hosts" ? "Pharmacy: healthcare, small-business\nLaw: policy, writing" : "Red: biology, pre-med\nBlue: policy, writing"} value={text} onChange={(e) => setText(e.target.value)} />
        <p role="status" className="min-h-5 text-muted-foreground">
          {!text.trim() ? "" : !found.length ? "No names found in that text."
            : found.length > MAX_TABLES ? `That is ${found.length} ${c.many}. This page takes up to ${MAX_TABLES}.`
              : `${found.length} ${found.length === 1 ? c.one : c.many} found. The first is ${found[0].name}, with ${found[0].tags || `no ${c.tags.toLowerCase()}`}.`}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row-reverse">
          <Button type="button" className="h-11 px-4" disabled={found.length < 2 || found.length > MAX_TABLES} onClick={() => use(fresh())}>Replace the list</Button>
          <Button type="button" variant="outline" className="h-11 px-4" disabled={!found.length || kept.length + found.length > MAX_TABLES || kept.length + found.length < 2} onClick={() => use([...kept, ...fresh()])}>Add to the list</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
