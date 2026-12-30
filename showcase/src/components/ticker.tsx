import { NumberTicker } from "@/components/ui/number-ticker";

/** The Magic UI ticker counts up from zero, so assistive technology gets the final number instead. */
export function Ticker({ value, className }: { value: number; className?: string }) {
  return (
    <span className={className}>
      <span className="sr-only">{value}</span>
      <NumberTicker aria-hidden value={value} className="tracking-tight text-inherit tabular-nums dark:text-inherit" />
    </span>
  );
}
