"use client";

import { useMemo, useState } from "react";
import { type ColumnDef, flexRender, getCoreRowModel, getFilteredRowModel, getSortedRowModel, type SortingState, useReactTable } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Download } from "lucide-react";
import { scheduleCsv } from "@solver/export";
import type { EventPlan } from "@solver/planning";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface Row { round: number; fam: string; host: string; shared: string; score: number }

const columns: ColumnDef<Row>[] = [
  { accessorKey: "round", header: "Round" },
  { accessorKey: "fam", header: "Fam" },
  { accessorKey: "host", header: "Host" },
  { accessorKey: "shared", header: "Shared interests" },
  { accessorKey: "score", header: "Score" },
];

export function ScheduleTable({ plan }: { plan: EventPlan }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [filter, setFilter] = useState("");
  const data = useMemo<Row[]>(() => plan.assignments.map((a) => {
    const host = plan.hosts.find((h) => h.hostId === a.hostId)!, fam = plan.fams.find((f) => f.groupId === a.groupId)!;
    return { round: a.round, fam: fam.name, host: host.name, shared: host.tags.filter((t) => fam.interests.includes(t)).join(", "), score: a.score };
  }), [plan]);
  // eslint-disable-next-line react-hooks/incompatible-library -- TanStack Table v8 is known to opt out of the compiler
  const table = useReactTable({
    data, columns, state: { sorting, globalFilter: filter }, onSortingChange: setSorting, onGlobalFilterChange: setFilter,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getFilteredRowModel: getFilteredRowModel(),
  });
  const download = () => {
    const url = URL.createObjectURL(new Blob([scheduleCsv(plan)], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "rotation.csv" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const rows = table.getRowModel().rows;
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-3">
        <Input className="h-11 max-w-xs" aria-label="Filter the schedule" placeholder="Filter by fam, host, or interest" value={filter} onChange={(e) => setFilter(e.target.value)} />
        <Button type="button" variant="outline" className="h-11 px-4" onClick={download}><Download aria-hidden />Download CSV</Button>
      </div>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((g) => (
              <TableRow key={g.id}>
                {g.headers.map((h) => {
                  const dir = h.column.getIsSorted();
                  const Icon = dir === "asc" ? ArrowUp : dir === "desc" ? ArrowDown : ArrowUpDown;
                  return (
                    <TableHead key={h.id} aria-sort={dir === "asc" ? "ascending" : dir === "desc" ? "descending" : "none"}>
                      <Button type="button" variant="ghost" className="h-11 px-2" onClick={h.column.getToggleSortingHandler()}>{flexRender(h.column.columnDef.header, h.getContext())}<Icon aria-hidden className="text-muted-foreground" /></Button>
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? rows.map((r) => (
              <TableRow key={r.id}>{r.getVisibleCells().map((c) => <TableCell key={c.id} className="px-4 py-3">{c.column.id === "shared" && !c.getValue() ? <span className="text-warn">None</span> : flexRender(c.column.columnDef.cell, c.getContext())}</TableCell>)}</TableRow>
            )) : <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">Nothing matches that filter.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
