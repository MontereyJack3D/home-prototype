"use client";

import Link from "next/link";
import { useState } from "react";
import { LIVE, liveWhat, TRADERS, type LiveTrade, type Trader } from "@/data/explore";
import { formatUsd } from "@/lib/format";
import { useAppStore, usePersona } from "@/lib/store";
import { BottomSheet } from "@/components/BottomSheet";
import { CheckIcon, ChevronRightIcon } from "@/components/icons";
import { Amounts, card, primaryBtn } from "@/components/explore/parts";

const FACE = ["from-accent to-gain", "from-warning to-loss", "from-gain to-accent"];
export function Face({ trader, size = 40 }: { trader: Trader; size?: number }) {
  const i = TRADERS.indexOf(trader);
  return (
    <span aria-hidden style={{ width: size, height: size }} className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-display font-semibold text-bg ${FACE[i % FACE.length]}`}>
      {trader.name[0]}
    </span>
  );
}

export function Stat({ k, v, cls = "text-fg" }: { k: string; v: string; cls?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{k}</dt>
      <dd className={`font-display font-medium ${cls}`}>{v}</dd>
    </div>
  );
}

export const traderById = (id: string | null) => TRADERS.find((t) => t.id === id);

/** The trader's latest trade, if it hasn't been copied or skipped yet. */
export const latestTrade = (traderId: string) => LIVE.find((l) => l.traderId === traderId);

export function FollowButton({ trader }: { trader: Trader }) {
  const on = usePersona((p) => p.following.includes(trader.id));
  const patch = useAppStore((s) => s.patch);
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? `Following ${trader.name}` : `Follow ${trader.name}`}
      onClick={() => patch((p) => ({ following: on ? p.following.filter((x) => x !== trader.id) : [...p.following, trader.id] }))}
      className={`flex min-h-[44px] shrink-0 items-center gap-1 rounded-pill border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${on ? "border-accent text-accent" : "border-border hover:bg-raised"}`}
    >
      {on && <CheckIcon size={14} strokeWidth={2.25} />}
      {on ? "Following" : "Follow"}
    </button>
  );
}

/** Set a size per trade. Nothing is ever bought from here: each trade asks first. */
export function CopySheet({ trader: t, onClose, onDone }: { trader: Trader | null; onClose: () => void; onDone: (msg: string, link?: { label: string; href: string }) => void }) {
  const now = usePersona((p) => (t ? p.copying[t.id] : undefined));
  const [amount, setAmount] = useState(now?.usd ?? 10);
  const patch = useAppStore((s) => s.patch);
  const offline = useAppStore((s) => s.condition === "offline");
  if (!t) return null;
  const save = () => {
    patch((p) => ({
      copying: { ...p.copying, [t.id]: { usd: amount, paused: false, since: Date.now() } },
      following: p.following.includes(t.id) ? p.following : [...p.following, t.id],
    }));
    onClose();
    const trade = latestTrade(t.id);
    onDone(now ? `Saved. $${amount} for each ${t.name} trade.` : `You'll be asked before each ${t.name} trade.${trade ? " There's one to look at now." : ""}`, trade ? { label: "Look", href: `/copy?trade=${trade.id}` } : undefined);
  };
  return (
    <BottomSheet open onClose={onClose} title={`Copy ${t.name}`} inPhoneFrame>
      <div className="space-y-4">
        <p className="text-sm text-secondary">When {t.name} trades, we&apos;ll show you the same trade at your size. Nothing happens until you approve it.</p>
        <div>
          <p className="mb-2 text-sm font-medium">Your size per trade</p>
          <Amounts values={[10, 25, 50]} value={amount} onChange={setAmount} />
        </div>
        <p className="rounded-card border border-warning/40 bg-warning/10 p-3 text-sm">
          {t.name}&apos;s worst drop in the last 90 days was {t.worstDropPct}%. On ${amount}, that&apos;s {formatUsd((amount * t.worstDropPct) / 100)}. Past results don&apos;t tell you what comes next.
        </p>
        <button type="button" disabled={offline} className={primaryBtn} onClick={save}>
          {offline ? "You're offline" : now ? "Save" : "Ask me before each trade"}
        </button>
        <p className="text-center text-xs text-muted">{t.name} earns a share of the fee when you copy a trade.</p>
      </div>
    </BottomSheet>
  );
}

const linkBtn = "min-h-[44px] rounded-pill px-3 text-sm font-medium text-accent hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent";

/** One trader I copy: my size, what's waiting, pause and stop. */
export function CopyingCard({ trader: t, onEdit, onDone }: { trader: Trader; onEdit: () => void; onDone: (msg: string) => void }) {
  const c = usePersona((p) => p.copying[t.id]);
  const handled = usePersona((p) => p.handledCopies);
  const patch = useAppStore((s) => s.patch);
  if (!c) return null;
  const trade = latestTrade(t.id);
  const pause = () => {
    patch((p) => ({ copying: { ...p.copying, [t.id]: { ...c, paused: !c.paused } } }));
    onDone(c.paused ? `You'll be asked before each ${t.name} trade again.` : `Paused. ${t.name}'s trades won't be shown to you.`);
  };
  const stop = () => {
    patch((p) => {
      const copying = { ...p.copying };
      delete copying[t.id];
      return { copying };
    });
    onDone(`Stopped copying ${t.name}. What you already bought is still yours.`);
  };
  return (
    <div className={`p-4 ${card}`}>
      <div className="flex items-center gap-3">
        <Face trader={t} />
        <p className="min-w-0 flex-1">
          <span className="block font-medium">You copy {t.name}</span>
          <span className="block text-sm text-muted">{c.paused ? "Paused" : `Asks first, $${c.usd} a trade`}</span>
        </p>
      </div>
      {!c.paused && trade && !handled.includes(trade.id) && <TradeAlert trade={trade} trader={t} usd={c.usd} />}
      <div className="-mx-3 mt-2 flex flex-wrap">
        <button type="button" onClick={onEdit} className={linkBtn}>
          Change size
        </button>
        <button type="button" onClick={pause} className={linkBtn}>
          {c.paused ? "Resume" : "Pause"}
        </button>
        <button type="button" onClick={stop} className={linkBtn}>
          Stop copying
        </button>
      </div>
    </div>
  );
}

function TradeAlert({ trade, trader, usd }: { trade: LiveTrade; trader: Trader; usd: number }) {
  return (
    <Link href={`/copy?trade=${trade.id}`} className="mt-3 flex min-h-[52px] items-center gap-3 rounded-card border border-accent/40 bg-accent/10 px-3 py-2 text-sm hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent">
      <span className="min-w-0 flex-1">
        <span className="block font-medium">
          {trader.name} {trade.verb.toLowerCase()} {liveWhat(trade)}
        </span>
        <span className="block text-secondary">Review it at ${usd}, or skip it</span>
      </span>
      <ChevronRightIcon size={16} className="text-muted" />
    </Link>
  );
}
