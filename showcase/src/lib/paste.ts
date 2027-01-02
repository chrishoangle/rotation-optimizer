// Reads a pasted list: spreadsheet rows, or one line each like "Pharmacy: healthcare, pharmd".
import { looksLikeHeader, parsePasted } from "@solver/paste";

export interface PastedRow { name: string; tags: string }

export function readList(text: string): PastedRow[] {
  const grid = text.includes("\t") ? parsePasted(text) : null;
  const rows = grid
    ? (looksLikeHeader(grid[0]) ? grid.slice(1) : grid).map(([name, ...rest]) => ({ name, rest }))
    : text.split(/\r?\n/).filter((l) => l.trim()).map((line) => {
      const cut = line.search(line.includes(":") ? /:/ : /,/);
      return cut < 0 ? { name: line, rest: [] } : { name: line.slice(0, cut), rest: [line.slice(cut + 1)] };
    });
  // Contact details are never wanted here, so a cell or word with an address is left out.
  const tags = (cells: string[]) => cells.flatMap((c) => c.split(/[,;]/)).map((t) => t.trim()).filter((t) => t && !t.includes("@"));
  return rows.map(({ name, rest }) => ({ name: name.trim().slice(0, 80), tags: tags(rest).join(", ").slice(0, 500) })).filter((r) => r.name && !r.name.includes("@"));
}
