"use client";

import { useState, type ReactNode } from "react";
import type { Portfolio } from "@/lib/balanceService";
import { BEFORE_PROBLEMS } from "@/lib/beforeProblems";
import { formatUsd } from "@/lib/format";
import { useAppStore } from "@/lib/store";
import { HIDDEN } from "@/components/BalanceBlock";
import {
  BridgeIcon,
  CandlesIcon,
  CashIcon,
  ClockIcon,
  CloseIcon,
  CompassIcon,
  MenuIcon,
  PlusIcon,
  ReceiveIcon,
  SavingsIcon,
  SendIcon,
  StarIcon,
  SwapIcon,
  TargetIcon,
  WalletIcon,
  type IconComponent,
} from "@/components/icons";

/**
 * A simplified current-style Home, for comparison. Everything the redesign
 * removes is here, each marked with a numbered callout. Tap a number to read
 * the problem. Same balance and holdings as the After view.
 */
export function BeforeHome({ data, balance }: { data: Portfolio; balance: ReactNode }) {
  const [open, setOpen] = useState<number | null>(null);
  const privacy = useAppStore((s) => s.privacyMode);
  const money = (n: number) => (privacy ? HIDDEN : formatUsd(n));
  const c = (n: number) => ({ n, open: open === n, onToggle: () => setOpen(open === n ? null : n) });

  return (
    <>
      <p className="-mb-2 flex items-center gap-2 rounded-card border border-callout/40 bg-callout/10 px-3 py-2 text-xs text-callout">
        <span className="font-semibold">Before</span>
        <span className="text-secondary">Current-style Home. Tap a number to see the problem.</span>
      </p>

      <Annotated {...c(1)}>
        <div className="relative overflow-hidden rounded-card bg-gradient-to-r from-accent/40 to-gain/30 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg/80">Limited time</p>
          <p className="mt-1 font-display text-lg font-semibold">Earn up to 8% APY on stablecoins</p>
          <span className="mt-2 inline-flex rounded-pill bg-fg px-3 py-2 text-sm font-semibold text-bg">
            Start earning
          </span>
          <CloseIcon size={16} className="absolute right-3 top-3 text-fg/70" />
        </div>
      </Annotated>

      <div>{balance}</div>

      <Annotated {...c(8)}>
        <div className="relative pb-10">
          <div className="grid grid-cols-6 gap-1">
            {(
              [
                ["Buy", PlusIcon],
                ["Swap", SwapIcon],
                ["Send", SendIcon],
                ["Receive", ReceiveIcon],
                ["Bridge", BridgeIcon],
                ["Earn", SavingsIcon],
              ] as [string, IconComponent][]
            ).map(([label, Icon]) => (
              <div key={label} className="flex flex-col items-center gap-1 text-[11px] text-secondary">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-raised">
                  <Icon size={18} />
                </span>
                {label}
              </div>
            ))}
          </div>
          {/* The separate + sheet, half open on top of the row it duplicates. */}
          <div className="absolute inset-x-2 top-8 rounded-t-card border border-border bg-surface px-3 pt-2 pb-3 shadow-2xl shadow-black">
            <span aria-hidden className="mx-auto mb-2 block h-1 w-8 rounded-full bg-border" />
            <div className="flex justify-between text-[11px] text-secondary">
              {(
                [
                  ["Perps", CandlesIcon],
                  ["Predict", TargetIcon],
                  ["Stake", SavingsIcon],
                  ["Card", CashIcon],
                  ["Sell", CashIcon],
                ] as [string, IconComponent][]
              ).map(([label, Icon]) => (
                <span key={label} className="flex flex-col items-center gap-1">
                  <Icon size={16} />
                  {label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Annotated>

      <Annotated {...c(7)}>
        <Fake className="flex items-center gap-3">
          <SavingsIcon size={20} className="text-gain" />
          <span className="flex-1 text-sm">
            <span className="block font-medium">Stake your ETH</span>
            <span className="text-muted">Earn up to 4% APY</span>
          </span>
          <span className="rounded-pill bg-gain/15 px-3 py-1 text-xs font-semibold text-gain">Earn</span>
        </Fake>
      </Annotated>

      <Annotated {...c(2)}>
        <Heading>Trade perps</Heading>
        <div className="flex gap-2 overflow-hidden">
          {[
            ["BTC-PERP", "$48,237", "+1.54%"],
            ["ETH-PERP", "$1,438", "+0.21%"],
            ["SOL-PERP", "$60.31", "+1.70%"],
          ].map(([name, price, ch]) => (
            <Fake key={name} className="w-[130px] shrink-0">
              <p className="text-xs text-muted">{name} · up to 50x</p>
              <p className="mt-1 font-medium">{price}</p>
              <p className="text-xs text-gain">{ch}</p>
              <div className="mt-2 grid grid-cols-2 gap-1 text-center text-[11px] font-semibold">
                <span className="rounded bg-gain/15 py-1 text-gain">Long</span>
                <span className="rounded bg-loss/15 py-1 text-loss">Short</span>
              </div>
            </Fake>
          ))}
        </div>
      </Annotated>

      <Annotated {...c(3)}>
        <Heading>Trending markets</Heading>
        <div className="space-y-2">
          {[
            ["BTC above $60k by March?", "31¢", "69¢"],
            ["Rate cut in January?", "58¢", "42¢"],
          ].map(([q, yes, no]) => (
            <Fake key={q} className="flex items-center gap-2">
              <span className="flex-1 text-sm">{q}</span>
              <span className="rounded bg-gain/15 px-2 py-1 text-xs font-semibold text-gain">Yes {yes}</span>
              <span className="rounded bg-loss/15 px-2 py-1 text-xs font-semibold text-loss">No {no}</span>
            </Fake>
          ))}
        </div>
      </Annotated>

      <section>
        <Heading indent={false}>Tokens</Heading>
        {data.tokens.length === 0 ? (
          <p className="text-sm text-muted">No tokens yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.tokens.slice(0, 3).map((t) => (
              <li key={t.symbol} className="flex items-center gap-3 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-raised text-[10px] font-semibold">
                  {t.ticker.slice(0, 3)}
                </span>
                <span className="flex-1 text-sm font-medium">
                  {t.name}
                  {t.networks && t.networks.length > 1 && (
                    <span className="block text-xs font-normal text-muted">
                      Shown once per network in this view
                    </span>
                  )}
                </span>
                <span className="text-sm font-medium">{money(t.valueUsd)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Annotated {...c(7)}>
        <Fake className="flex items-center gap-3">
          <SavingsIcon size={20} className="text-gain" />
          <span className="flex-1 text-sm">
            <span className="block font-medium">Put your idle stablecoins to work</span>
            <span className="text-muted">Earn up to 8% APY</span>
          </span>
          <span className="rounded-pill bg-gain/15 px-3 py-1 text-xs font-semibold text-gain">Earn</span>
        </Fake>
      </Annotated>

      <Annotated {...c(4)}>
        <Heading>Popular</Heading>
        <ul className="divide-y divide-border">
          {[
            ["BTC", "$48,237.49", "+1.54%"],
            ["ETH", "$1,438.35", "+0.21%"],
            ["DOGE", "$0.08", "-2.10%"],
            ["PEPE", "$0.0000011", "+9.80%"],
          ].map(([t, p, ch]) => (
            <li key={t} className="flex items-center gap-2 py-2 text-sm">
              <StarIcon size={14} className="text-muted" />
              <span className="flex-1 font-medium">{t}</span>
              <span className="text-secondary">{p}</span>
              <span className={`w-14 text-right ${ch.startsWith("-") ? "text-loss" : "text-gain"}`}>{ch}</span>
            </li>
          ))}
        </ul>
      </Annotated>

      <Annotated {...c(5)}>
        <Heading>Top traders</Heading>
        <ul className="space-y-2">
          {[
            ["whale_hunter", "+182%"],
            ["degen.eth", "+96%"],
            ["sol_maxi", "+71%"],
          ].map(([name, pnl]) => (
            <li key={name} className="flex items-center gap-3 text-sm">
              <span aria-hidden className="h-8 w-8 rounded-full bg-gradient-to-br from-warning/60 to-loss/60" />
              <span className="flex-1">
                <span className="block font-medium">{name}</span>
                <span className="text-xs text-gain">{pnl} in 30 days</span>
              </span>
              <span className="rounded-pill border border-border px-3 py-1 text-xs font-medium">Copy</span>
            </li>
          ))}
        </ul>
      </Annotated>

      <Annotated {...c(6)}>
        <Heading>NFTs</Heading>
        <p className="mb-2 text-xs text-muted">No NFTs yet. Discover trending collections.</p>
        <div className="grid grid-cols-2 gap-2">
          {["from-accent/50 to-loss/40", "from-gain/40 to-accent/40", "from-warning/50 to-gain/30", "from-loss/40 to-warning/40"].map(
            (g) => (
              <div key={g} aria-hidden className={`aspect-square rounded-card bg-gradient-to-br ${g}`} />
            ),
          )}
        </div>
      </Annotated>
    </>
  );
}

/** Old five-tab nav with its own + in the middle. */
export function BeforeNav() {
  return (
    <nav
      aria-label="Before view navigation (not interactive)"
      className="sticky bottom-0 z-20 grid grid-cols-5 border-t border-border bg-bg px-2 pt-2 pb-[max(env(safe-area-inset-bottom),12px)] text-[11px] text-muted"
    >
      {(
        [
          ["Wallet", WalletIcon],
          ["Explore", CompassIcon],
          ["", PlusIcon],
          ["Activity", ClockIcon],
          ["More", MenuIcon],
        ] as [string, IconComponent][]
      ).map(([label, Icon], i) => (
        <span key={i} className="flex flex-col items-center gap-1">
          {label ? (
            <>
              <Icon size={20} />
              {label}
            </>
          ) : (
            <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-bg">
              <Icon size={22} />
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}

function Annotated({
  n,
  open,
  onToggle,
  children,
}: {
  n: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const p = BEFORE_PROBLEMS.find((x) => x.n === n)!;
  return (
    <section className="relative rounded-card outline-1 outline-offset-4 outline-callout/60 outline-dashed">
      {children}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={`Problem ${n}: ${p.title}`}
        className="absolute -left-[22px] -top-[22px] z-10 flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-callout"
      >
        {/* 28px dot, 44px tap target. */}
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-callout text-sm font-bold text-bg shadow-lg ring-2 ring-bg">
          {n}
        </span>
      </button>
      {open && (
        <div
          role="note"
          className="absolute left-2 right-2 top-5 z-20 rounded-card border border-callout/50 bg-surface p-3 text-sm shadow-2xl shadow-black"
        >
          <p className="font-semibold text-callout">
            {n}. {p.title}
          </p>
          <p className="mt-1 text-secondary">{p.why}</p>
        </div>
      )}
    </section>
  );
}

function Fake({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-card border border-border bg-surface p-3 ${className}`}>{children}</div>;
}

/** Indented by default so the callout number never covers the heading. */
function Heading({ children, indent = true }: { children: ReactNode; indent?: boolean }) {
  return <h2 className={`mb-2 font-display text-base font-semibold ${indent ? "pl-5" : ""}`}>{children}</h2>;
}
