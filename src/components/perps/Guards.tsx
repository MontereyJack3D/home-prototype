"use client";

import { useId } from "react";
import { cleanAmount } from "@/components/flow/kit";
import { formatPrice, formatSignedUsd } from "@/lib/format";
import { priceAt, resultAt, type PerpSide } from "@/lib/perps";

export type GuardText = { stop: string; profit: string };

type Position = { side: PerpSide; sizeUsd: number; entryPrice: number; liqPrice: number };

/** What is wrong with a stop loss or take profit price, or null when it works. */
export function guardProblem(p: Position, mark: number, g: GuardText): string | null {
  const long = p.side === "Long";
  const stop = parseFloat(g.stop);
  const profit = parseFloat(g.profit);
  if (g.stop && (!stop || (long ? stop >= mark : stop <= mark))) return `A stop loss on a ${p.side.toLowerCase()} has to be ${long ? "below" : "above"} the price now, ${formatPrice(mark)}.`;
  if (g.stop && (long ? stop <= p.liqPrice : stop >= p.liqPrice)) return `The trade would already be closed at ${formatPrice(p.liqPrice)}. Set the stop loss before that.`;
  if (g.profit && (!profit || (long ? profit <= mark : profit >= mark))) return `Take profit on a ${p.side.toLowerCase()} has to be ${long ? "above" : "below"} the price now, ${formatPrice(mark)}.`;
  return null;
}

export const guardValues = (g: GuardText) => ({ stopLoss: g.stop ? parseFloat(g.stop) : undefined, takeProfit: g.profit ? parseFloat(g.profit) : undefined });

/** Two prices that close the trade on their own. Each says in dollars what it would mean. */
export function Guards({ position, mark, value, onChange }: { position: Position; mark: number; value: GuardText; onChange: (g: GuardText) => void }) {
  const room = (Math.abs(position.liqPrice - mark) / mark) * 100;
  return (
    <div className="space-y-4">
      <Guard
        label="Stop loss"
        hint="Closes it if the price goes against you"
        steps={[3, 5, 10].filter((s) => s < room - 0.3)}
        priceFor={(s) => priceAt(position.side, mark, -s)}
        text={value.stop}
        onChange={(stop) => onChange({ ...value, stop })}
        result={value.stop ? `About ${formatSignedUsd(resultAt(position, parseFloat(value.stop) || 0))} if it closes there` : null}
      />
      <Guard
        label="Take profit"
        hint="Closes it once you're up this much"
        steps={[5, 10, 20]}
        priceFor={(s) => priceAt(position.side, mark, s)}
        text={value.profit}
        onChange={(profit) => onChange({ ...value, profit })}
        result={value.profit ? `About ${formatSignedUsd(resultAt(position, parseFloat(value.profit) || 0))} if it closes there` : null}
      />
    </div>
  );
}

function Guard({ label, hint, steps, priceFor, text, onChange, result }: { label: string; hint: string; steps: number[]; priceFor: (pct: number) => number; text: string; onChange: (v: string) => void; result: string | null }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-center gap-3">
        <label htmlFor={id} className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{label}</span>
          <span className="block text-xs text-muted">{hint}</span>
        </label>
        <span className="flex min-h-[44px] w-36 items-center gap-1 rounded-card border border-border bg-raised px-3 focus-within:border-accent">
          <span aria-hidden className="text-muted">
            $
          </span>
          <input id={id} inputMode="decimal" autoComplete="off" value={text} onChange={(e) => onChange(cleanAmount(e.target.value))} placeholder="Off" className="w-full min-w-0 bg-transparent font-display text-fg placeholder:text-muted focus:outline-none" />
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {steps.map((s) => {
          const v = String(priceFor(s));
          return (
            <button key={s} type="button" aria-pressed={text === v} onClick={() => onChange(v)} className={`min-h-[44px] rounded-pill border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${text === v ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"}`}>
              {s}%
            </button>
          );
        })}
        <button type="button" aria-pressed={!text} onClick={() => onChange("")} className={`min-h-[44px] rounded-pill border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${text ? "border-border text-secondary hover:bg-raised" : "border-accent bg-accent/10 text-fg"}`}>
          Off
        </button>
      </div>
      <p aria-live="polite" className="mt-1 min-h-[16px] text-xs text-secondary">
        {result}
      </p>
    </div>
  );
}
