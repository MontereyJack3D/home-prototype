"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CheckIcon } from "@/components/icons";
import { PendingPill } from "@/components/PendingPill";
import { PositionCard } from "@/components/PositionCard";
import { TokenRow } from "@/components/TokenRow";
import { derivePortfolio } from "@/lib/balanceService";
import type { TxDraft } from "@/lib/ledger";
import { useAppStore } from "@/lib/store";
import { formatUsd } from "@/lib/format";

// ---------- Choice group ----------

export type ChoiceOption<T extends string> = {
  value: T;
  label: string;
  hint?: string;
  badge?: string;
};

/** Radio choices drawn as chips or cards. Native radios, so keyboard and screen readers work. */
export function ChoiceGroup<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
  columns = 4,
  layout = "chip",
}: {
  legend: string;
  name: string;
  options: ChoiceOption<T>[];
  value: T;
  onChange: (v: T) => void;
  columns?: 2 | 3 | 4;
  layout?: "chip" | "card";
}) {
  const grid = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" }[columns];
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-secondary">{legend}</legend>
      <div className={layout === "card" ? "grid gap-2" : `grid gap-2 ${grid}`}>
        {options.map((o) => {
          const on = o.value === value;
          const base = on
            ? "border-accent bg-accent/10 text-fg"
            : "border-border text-secondary hover:bg-raised";
          return (
            <label
              key={o.value}
              className={`cursor-pointer border focus-within:outline-2 focus-within:outline-accent ${base} ${
                layout === "card"
                  ? "flex min-h-[64px] items-center justify-between gap-3 rounded-card px-4 py-3"
                  : "flex min-h-[48px] flex-col items-center justify-center rounded-pill px-2 text-sm font-medium"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={on}
                onChange={() => onChange(o.value)}
                className="sr-only"
              />
              {layout === "card" ? (
                <>
                  <span>
                    <span className="block font-medium text-fg">{o.label}</span>
                    {o.hint && <span className="block text-sm text-muted">{o.hint}</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    {o.badge && (
                      <span className="rounded-pill bg-raised px-2 py-1 text-xs font-medium text-secondary">
                        {o.badge}
                      </span>
                    )}
                    <span
                      aria-hidden
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        on ? "border-accent bg-accent text-bg" : "border-border"
                      }`}
                    >
                      {on && <CheckIcon size={12} strokeWidth={3} />}
                    </span>
                  </span>
                </>
              ) : (
                <>
                  {o.label}
                  {o.hint && <span className="text-[11px] font-normal text-muted">{o.hint}</span>}
                </>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

// ---------- Review ----------

export function ReviewCard({ children }: { children: ReactNode }) {
  return (
    <section aria-label="Review" className="rounded-card border border-border bg-surface px-4">
      <h2 className="pt-3 font-display text-base font-semibold">Review</h2>
      <dl className="divide-y divide-border text-sm">{children}</dl>
    </section>
  );
}

export function ReviewRow({
  label,
  value,
  note,
  emphasis,
}: {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  emphasis?: boolean;
}) {
  return (
    <div className="py-3">
      <div className="flex items-baseline justify-between gap-4">
        <dt className="text-muted">{label}</dt>
        <dd className={emphasis ? "font-display text-base font-semibold text-fg" : "text-right font-medium text-fg"}>
          {value}
        </dd>
      </div>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

export function PrimaryButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-[52px] w-full rounded-pill bg-accent text-base font-semibold text-bg hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      {children}
    </button>
  );
}

// ---------- Done ----------

/** End of every path: a preview of exactly what Home will show, built from the same balance service. */
export function WhatHomeShows({ draft, id }: { draft: TxDraft; id: string }) {
  const userState = useAppStore((s) => s.userState);
  const persona = useAppStore((s) => s.personas[s.userState]);
  const waiting = persona.pending.some((x) => x.id === id && x.status === "pending");
  // The same account with this change already applied.
  const p = derivePortfolio(userState, waiting ? { ...persona, ledger: [{ id, accountId: persona.accountId, at: 0, effects: draft.effects, tx: draft.tx }, ...persona.ledger] } : persona);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gain/15 text-gain">
          <CheckIcon size={20} strokeWidth={2.5} />
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold">You&apos;re all set</h2>
          <p className="text-sm text-secondary">It is on its way. This usually takes a few seconds.</p>
        </div>
      </div>

      <section aria-labelledby="after-h" className="rounded-card border border-border bg-surface p-4">
        <h3 id="after-h" className="font-display text-base font-semibold">
          What Home shows after this
        </h3>
        <div className="mt-3 space-y-3">
          <div>
            <p className="text-xs text-muted">Balance</p>
            <p className="font-display text-3xl font-semibold">{formatUsd(p.totals.totalUsd)}</p>
          </div>
          <PendingPill label={draft.label} href={`/receipt?id=${id}`} status={waiting ? "pending" : "confirmed"} />
          {p.predictions.map((pr) => (
            <PositionCard key={pr.id} variant="prediction" position={pr} />
          ))}
          {p.tokens.length > 0 && (
            <div className="-mx-2">
              {p.tokens.map((t) => (
                <TokenRow key={t.symbol} token={t} />
              ))}
            </div>
          )}
          {userState === "new" && (
            <p className="flex items-center gap-2 text-sm text-secondary">
              <CheckIcon size={16} strokeWidth={2.25} className="text-gain" />
              Setup checklist: 3 of 3 done
            </p>
          )}
          <p className="text-xs text-muted">
            Home switches to your holdings view: your 4 shortcuts up top, everything else one tap away.
          </p>
        </div>
      </section>

      <Link
        href="/home"
        className="flex min-h-[52px] items-center justify-center rounded-pill bg-accent font-semibold text-bg hover:brightness-110"
      >
        Go to Home
      </Link>
    </div>
  );
}

/** Scroll the phone screen back to the top, e.g. when a flow moves to its done state. */
export const scrollPhoneToTop = () =>
  document.querySelector("[data-scroll]")?.scrollTo({ top: 0 });
