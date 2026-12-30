"use client";

import type { ReactNode } from "react";
import { priceSeries, type MarketInfo } from "@/lib/market";

/** A row of filter chips. One is always on. */
export function Chips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.id)}
            className={`min-h-[44px] shrink-0 rounded-pill border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${
              on ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Today's price as a small line. Decorative: the change is written next to it. */
export function Spark({ market, width = 56, height = 24, mark = false }: { market: MarketInfo; width?: number; height?: number; mark?: boolean }) {
  const s = priceSeries(market, "1D");
  const min = Math.min(...s);
  const span = Math.max(...s) - min || 1;
  const pt = (v: number, i: number): [number, number] => [
    (i / (s.length - 1)) * width,
    height - 2 - ((v - min) / span) * (height - 4),
  ];
  const up = market.changePct["1D"] >= 0;
  const at = Math.floor(s.length * 0.82);
  const [mx, my] = pt(s[at], at);
  return (
    <svg aria-hidden width={width} height={height} viewBox={`0 0 ${width} ${height}`} className={`shrink-0 ${up ? "text-gain" : "text-loss"}`}>
      <polyline
        points={s.map((v, i) => pt(v, i).map((n) => n.toFixed(1)).join(",")).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      {mark && <circle cx={mx} cy={my} r="4" className="fill-fg stroke-bg" strokeWidth="2" />}
    </svg>
  );
}

export function ChangeText({ pct }: { pct: number }) {
  const cls = pct > 0 ? "text-gain" : pct < 0 ? "text-loss" : "text-muted";
  return (
    <span className={cls}>
      {pct > 0 ? "+" : ""}
      {pct.toFixed(2)}%
    </span>
  );
}

export function RoomIntro({ children }: { children: ReactNode }) {
  return <p className="text-sm text-secondary">{children}</p>;
}

export const card = "rounded-card border border-border bg-surface";
export const primaryBtn =
  "min-h-[48px] w-full rounded-pill bg-accent px-4 font-semibold text-bg hover:brightness-110 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Pick one of a few amounts. */
export function Amounts({ values, value, onChange }: { values: number[]; value: number; onChange: (n: number) => void }) {
  return (
    <div role="radiogroup" aria-label="Amount" className="grid grid-cols-3 gap-2">
      {values.map((v) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={v === value}
          onClick={() => onChange(v)}
          className={`min-h-[44px] rounded-pill border text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${
            v === value ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"
          }`}
        >
          ${v}
        </button>
      ))}
    </div>
  );
}
