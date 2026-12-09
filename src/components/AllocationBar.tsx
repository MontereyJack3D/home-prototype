import { HIDDEN } from "@/components/BalanceBlock";
import { formatUsd } from "@/lib/format";

export type AllocationSlice = { label: string; valueUsd: number; color: string };

export type AllocationBarProps = {
  slices: AllocationSlice[];
  privacy?: boolean;
};

/** Whole-number shares that always add up to 100 (largest remainder). */
export function shares(values: number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0) return values.map(() => 0);
  const raw = values.map((v) => (v / total) * 100);
  const floored = raw.map(Math.floor);
  let left = 100 - floored.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left-- <= 0) break;
    floored[i] += 1;
  }
  return floored;
}

/** Where the money is: one bar, one legend row per slice. */
export function AllocationBar({ slices, privacy }: AllocationBarProps) {
  const pct = shares(slices.map((s) => s.valueUsd));
  const summary = slices.map((s, i) => `${s.label} ${pct[i]}%`).join(", ");

  return (
    <section aria-label={`Allocation: ${summary}`}>
      <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-raised">
        {slices.map((s, i) => (
          <span key={s.label} style={{ width: `${pct[i]}%`, backgroundColor: s.color }} />
        ))}
      </div>
      <ul aria-hidden className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {slices.map((s, i) => (
          <li key={s.label} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: s.color }} />
            <span className="text-secondary">{s.label}</span>
            <span className="font-medium text-fg">{pct[i]}%</span>
            <span className="text-muted">{privacy ? HIDDEN : formatUsd(s.valueUsd)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
