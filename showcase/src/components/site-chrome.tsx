"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [["/optimize/", "Optimize"], ["/results/", "Results"], ["/compare/", "Compare"], ["/about/", "About"]] as const;
export const REPO = "https://github.com/chrishoangle/rotation-optimizer";
// The planner is served beside this site: at /app/ on Pages, and from a local copy everywhere else.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const PLANNER = BASE ? `${BASE}/app/` : "/app/index.html";

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <Button variant="ghost" size="icon" className="size-11 sm:size-9" aria-label="Switch between light and dark theme"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
      <Moon className="dark:hidden" aria-hidden />
      <Sun className="hidden dark:block" aria-hidden />
    </Button>
  );
}

export function SiteHeader() {
  const path = usePathname();
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 sm:h-16 sm:flex-nowrap sm:px-6">
        <Link href="/" className="flex h-12 items-center text-base font-semibold tracking-tight">Rotation Optimizer</Link>
        <nav aria-label="Main" className="order-last -mx-2 flex w-full sm:order-none sm:mx-0 sm:ml-auto sm:w-auto">
          {NAV.map(([href, label]) => {
            const here = path.replace(/\/?$/, "/") === href;
            return (
              <Link key={href} href={href} aria-current={here ? "page" : undefined}
                className={cn("flex h-11 items-center border-b-2 border-transparent px-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:h-16 sm:px-3",
                  here && "border-primary font-medium text-foreground")}>{label}</Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center sm:ml-0">
          <a href={REPO} className="flex h-11 items-center px-2 text-sm text-muted-foreground hover:text-foreground">GitHub</a>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:justify-between sm:px-6">
        <p>Built by Christopher Le. Everything you enter stays in this browser.</p>
        <p><a className="underline underline-offset-4 hover:text-foreground" href={PLANNER}>Open the full dinner planner</a></p>
      </div>
    </footer>
  );
}
