"use client";

import { useState } from "react";
import type { UserState } from "@/data/mock";
import { formatUsd } from "@/lib/format";
import { BottomSheet } from "@/components/BottomSheet";
import { CheckIcon, CopyIcon } from "@/components/icons";
import { LIVE, TRADERS, type Trader } from "@/data/explore";
import { useAppStore } from "@/lib/store";
import { marketBySymbol } from "@/lib/market";
import { Amounts, card, ChangeText, Chips, primaryBtn, Spark } from "./parts";

type View = "live" | "top" | "following";

/** Traders: what they did, how it went, and how badly it has gone before. */
export function FollowRoom({ userState, openId, onDone }: { userState: UserState; openId: string | null; onDone: (msg: string) => void }) {
  const [view, setView] = useState<View>(openId ? "top" : "live");
  const [following, setFollowing] = useState<string[]>(userState === "trader" ? ["rio"] : []);
  const [copying, setCopying] = useState<Trader | null>(null);
  const toggle = (id: string) => setFollowing((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  const byId = (id: string) => TRADERS.find((t) => t.id === id)!;
  const list = view === "following" ? TRADERS.filter((t) => following.includes(t.id)) : openId ? [byId(openId) ?? TRADERS[0], ...TRADERS.filter((t) => t.id !== openId)] : TRADERS;

  return (
    <div className="flex flex-col gap-4">
      <Chips
        label="View"
        options={[
          { id: "live", label: "Live trades" },
          { id: "top", label: "Traders" },
          { id: "following", label: `Following${following.length ? ` ${following.length}` : ""}` },
        ]}
        value={view}
        onChange={setView}
      />

      {view === "live" && (
        <ul className="flex flex-col gap-2">
          {LIVE.map((l) => {
            const t = byId(l.traderId);
            const m = marketBySymbol(l.symbol)!;
            return (
              <li key={l.id} className={`p-4 ${card}`}>
                <div className="flex items-center gap-3">
                  <Face trader={t} />
                  <p className="min-w-0 flex-1 text-sm">
                    <span className="font-medium">{t.name}</span> <span className="text-secondary">{l.verb.toLowerCase()}</span>{" "}
                    <span className="font-medium">
                      {formatUsd(l.amountUsd).replace(".00", "")} of {m.ticker}
                    </span>
                    <span className="block text-xs text-muted">{l.ago} ago</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setCopying(t)}
                    className="min-h-[44px] rounded-pill bg-raised px-4 text-sm font-semibold hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    Copy
                  </button>
                </div>
                {l.note && <p className="mt-2 text-sm text-secondary">&ldquo;{l.note}&rdquo;</p>}
                <div className="mt-3 flex items-end justify-between gap-3">
                  <Spark market={m} width={230} height={44} mark />
                  <span className="text-right text-xs">
                    <span className="block text-muted">{m.ticker} today</span>
                    <ChangeText pct={m.changePct["1D"]} />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {view !== "live" && (
        <>
          {view === "top" && <p className="text-xs text-muted">Steadiest first, not biggest gain first. Last 90 days.</p>}
          {list.length === 0 ? (
            <p className={`p-4 text-sm text-secondary ${card}`}>You don&apos;t follow anyone yet. Following is free and never trades for you.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {list.map((t) => {
                const on = following.includes(t.id);
                return (
                  <li key={t.id} className={`p-4 ${card}`}>
                    <div className="flex items-center gap-3">
                      <Face trader={t} />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-medium">{t.name}</h3>
                        <p className="text-xs text-muted">
                          {t.focus} · {t.months} months
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggle(t.id)}
                        className={`flex min-h-[44px] items-center gap-1 rounded-pill border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${
                          on ? "border-accent text-accent" : "border-border hover:bg-raised"
                        }`}
                      >
                        {on && <CheckIcon size={14} strokeWidth={2.25} />}
                        {on ? "Following" : "Follow"}
                      </button>
                    </div>
                    <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-sm">
                      <Stat k="Return" v={`+${t.returnPct}%`} cls="text-gain" />
                      <Stat k="Worst drop" v={`-${t.worstDropPct}%`} cls="text-loss" />
                      <Stat k="Copied by" v={t.copiers.toLocaleString("en-US")} />
                    </dl>
                    <button
                      type="button"
                      onClick={() => setCopying(t)}
                      className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-pill bg-raised text-sm font-semibold hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <CopyIcon size={16} />
                      Copy {t.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {userState === "trader" && (
        <button
          type="button"
          onClick={() => onDone("Sharing setup isn't part of this prototype.")}
          className="min-h-[64px] rounded-card border border-accent/40 bg-accent/10 px-4 py-3 text-left text-sm hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent"
        >
          <span className="block font-medium">Share your own trades</span>
          <span className="block text-secondary">Earn 15% of the fees when someone copies you. Your balance stays private.</span>
        </button>
      )}

      <CopySheet key={copying?.id ?? "none"} trader={copying} onClose={() => setCopying(null)} onDone={onDone} />
    </div>
  );
}

function CopySheet({ trader: t, onClose, onDone }: { trader: Trader | null; onClose: () => void; onDone: (msg: string) => void }) {
  const [amount, setAmount] = useState(10);
  const offline = useAppStore((s) => s.condition === "offline");
  if (!t) return null;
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
        <button
          type="button"
          disabled={offline}
          className={primaryBtn}
          onClick={() => {
            onClose();
            onDone(`You'll be asked before each ${t.name} trade.`);
          }}
        >
          {offline ? "You're offline" : "Ask me before each trade"}
        </button>
        <p className="text-center text-xs text-muted">{t.name} earns a share of the fee when you copy a trade.</p>
      </div>
    </BottomSheet>
  );
}

const FACE = ["from-accent to-gain", "from-warning to-loss", "from-gain to-accent"];
function Face({ trader }: { trader: Trader }) {
  const i = TRADERS.indexOf(trader);
  return (
    <span aria-hidden className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-display font-semibold text-bg ${FACE[i % FACE.length]}`}>
      {trader.name[0]}
    </span>
  );
}

function Stat({ k, v, cls = "text-fg" }: { k: string; v: string; cls?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{k}</dt>
      <dd className={`font-display font-medium ${cls}`}>{v}</dd>
    </div>
  );
}
