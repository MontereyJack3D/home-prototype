"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Perp } from "@/data/mock";
import type { Portfolio } from "@/lib/balanceService";
import { formatPrice, formatSignedUsd, formatUsd, pnlColor, shortUsd } from "@/lib/format";
import { creditPerps, markOf, NEAR_PCT, planMargin, reducePerp, resultAt, roomPct, withMargin } from "@/lib/perps";
import { useAppStore, usePersona } from "@/lib/store";
import { HIDDEN } from "@/components/BalanceBlock";
import { BottomSheet } from "@/components/BottomSheet";
import { ChevronRightIcon, SpinnerIcon } from "@/components/icons";
import { AmountBox, EmptyState, FlowPage, Gate, MainButton, primaryCls, ReviewDetails, secondaryCls, useConfirm, useMoney, type Problem } from "@/components/flow/kit";
import { PayWith } from "@/components/flow/PayWith";
import { ReviewRow } from "@/components/onboarding/parts";
import { Amounts } from "@/components/explore/parts";
import { PositionCard } from "@/components/PositionCard";
import { guardProblem, Guards, guardValues } from "./Guards";

type Sheet = "margin" | "reduce" | "close" | "stop" | "out";
const isSheet = (s: string | null): s is Sheet => ["margin", "reduce", "close", "stop"].includes(s ?? "");

/** One open position, or the whole perps account when no id is given. ?do=margin, reduce, close or stop opens that step. */
export function PositionScreen() {
  const params = useSearchParams();
  const id = params.get("id");
  const start = params.get("do");
  return (
    <FlowPage title={id ? "Position" : "Perps account"}>
      <Gate what="your positions">
        {(data, spend) => {
          if (!id) return <PerpsAccount data={data} spend={spend} />;
          const p = data.perps?.positions.find((x) => x.id === id);
          return p ? <Position key={`${id}-${start}`} p={p} data={data} spend={spend} start={isSheet(start) ? start : null} /> : <Gone id={id} />;
        }}
      </Gate>
    </FlowPage>
  );
}

function Gone({ id }: { id: string }) {
  const opening = usePersona((p) => p.pending.find((x) => x.about === id));
  return opening ? (
    <EmptyState title="Almost there" body="This position is still opening. It shows here the moment it's done." action={{ label: "See its progress", href: `/receipt?id=${opening.id}` }} />
  ) : (
    <EmptyState title="This position is closed" body="What happened is in Activity. Or it belongs to another account." action={{ label: "See Activity", href: "/history" }} />
  );
}

/** How much room is left before it closes by itself. Always on screen, in dollars and percent. */
function Room({ p }: { p: Perp }) {
  const mark = markOf(p.asset);
  const pct = roomPct(p);
  const near = pct < NEAR_PCT;
  return (
    <section aria-label="Distance to liquidation" className={`rounded-card border p-4 ${near ? "border-warning/60 bg-warning/5" : "border-border bg-surface"}`}>
      <p className={`font-display text-lg font-semibold ${near ? "text-warning" : ""}`}>
        {pct.toFixed(1)}% from liquidation
      </p>
      <p className="mt-1 text-sm text-secondary">
        {p.asset} is at {formatPrice(mark)}. If it {p.side === "Long" ? "falls" : "rises"} {formatPrice(Math.abs(mark - p.liqPrice))} to {formatPrice(p.liqPrice)}, this closes by itself and you lose what you put in.
      </p>
      <div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-raised">
        <div className={`h-full rounded-full ${near ? "bg-warning" : "bg-accent"}`} style={{ width: `${Math.max(3, Math.min(100, pct * 2))}%` }} />
      </div>
    </section>
  );
}

function Position({ p, data, spend, start }: { p: Perp; data: Portfolio; spend: Portfolio; start: Sheet | null }) {
  const money = useMoney();
  const privacy = useAppStore((s) => s.privacyMode);
  const busy = usePersona((x) => x.pending.find((t) => t.about === p.id && t.status === "pending"));
  const [sheet, setSheet] = useState<Sheet | null>(busy ? null : start);
  const [said, setSaid] = useState("");
  const close = () => setSheet(null);
  const rows: [string, string][] = [
    ["Position size", money(p.sizeUsd)],
    ["You put in", money(p.marginUsd)],
    ["Opened at", formatPrice(p.entryPrice)],
    [`${p.asset} now`, formatPrice(markOf(p.asset))],
  ];
  return (
    <>
      <section aria-label="Result so far">
        <p className="font-medium">
          {p.asset} {p.leverage}x <span className={p.side === "Long" ? "text-gain" : "text-loss"}>{p.side}</span>
        </p>
        <p className={`font-display text-4xl font-semibold tabular-nums ${privacy ? "text-fg" : pnlColor(p.pnlUsd)}`}>{privacy ? HIDDEN : formatSignedUsd(p.pnlUsd)}</p>
        <p className="text-sm text-muted">Result so far. It gains if {p.asset} goes {p.side === "Long" ? "up" : "down"}.</p>
      </section>

      <Room p={p} />

      {busy && (
        <Link href={`/receipt?id=${busy.id}`} className="flex min-h-[52px] items-center gap-3 rounded-card border border-border bg-surface px-4 text-sm hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
          <SpinnerIcon size={18} className="animate-spin text-warning motion-reduce:animate-none" />
          <span className="flex-1">{busy.label}. You can make another change once it&apos;s done.</span>
          <ChevronRightIcon size={16} className="text-muted" />
        </Link>
      )}

      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["margin", "Add margin"],
            ["reduce", "Reduce"],
            ["close", "Close"],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" disabled={!!busy} onClick={() => setSheet(id)} className={`${id === "margin" && p.nearLiquidation ? primaryCls : secondaryCls} !min-h-[48px] !px-2 text-sm`}>
            {label}
          </button>
        ))}
      </div>

      <button type="button" disabled={!!busy} onClick={() => setSheet("stop")} className="flex min-h-[64px] items-center gap-3 rounded-card border border-border bg-surface px-4 py-2 text-left hover:bg-raised disabled:text-muted focus-visible:outline-2 focus-visible:outline-accent">
        <span className="flex-1">
          <span className="block font-medium">Stop loss and take profit</span>
          <span className="block text-sm text-muted">
            {p.stopLoss ? `Stops at ${formatPrice(p.stopLoss)}` : "No stop loss"} · {p.takeProfit ? `Takes profit at ${formatPrice(p.takeProfit)}` : "No take profit"}
          </span>
        </span>
        <span className="text-sm font-medium text-accent">{p.stopLoss || p.takeProfit ? "Change" : "Set"}</span>
      </button>
      <p role="status" className={said ? "text-sm text-secondary" : "sr-only"}>
        {said}
      </p>

      <dl className="divide-y divide-border rounded-card border border-border bg-surface px-4 text-sm">
        {rows.map(([k, v]) => (
          <ReviewRow key={k} label={k} value={v} />
        ))}
      </dl>

      {sheet === "margin" && <MarginSheet p={p} spend={spend} onClose={close} />}
      {(sheet === "reduce" || sheet === "close") && <CloseSheet p={p} data={data} all={sheet === "close"} onClose={close} />}
      {sheet === "stop" && <StopSheet p={p} onClose={close} onDone={setSaid} />}
    </>
  );
}

// ---------- Add margin ----------

/** Also opened from the position card on Home. */
export function MarginSheet({ p, spend, onClose }: { p: Perp; spend: Portfolio; onClose: () => void }) {
  const [amount, setAmount] = useState(100);
  const [review, setReview] = useState(false);
  const [payId, setPayId] = useState<string | null>(null);
  const [feeId, setFeeId] = useState<string | null>(null);
  const confirm = useConfirm();
  const pay = planMargin(spend, amount, 0, payId, feeId);
  const next = withMargin(p, amount);
  const what = `${p.asset} ${p.side.toLowerCase()}`;
  return (
    <BottomSheet open onClose={onClose} title={review ? "Review" : `Add margin to ${what}`} inPhoneFrame>
      {review ? (
        <div className="space-y-4">
          <ReviewDetails
            leavesLabel="You add"
            leaves={{ value: pay.leaves }}
            arrivesLabel="New liquidation price"
            arrives={{ value: formatPrice(next.liqPrice), note: `${roomPct(next).toFixed(1)}% away. It is ${roomPct(p).toFixed(1)}% away now.` }}
            feeUsd={pay.feeUsd}
            fee={pay.fee}
            onFee={setFeeId}
            takes="A few seconds"
            risks={[`This puts ${formatUsd(next.marginUsd)} in the trade in all, and you can lose all of it.`, "Adding margin makes a close less likely. It doesn't rule it out."]}
          />
          <MainButton
            networks={pay.networks}
            onClick={() => {
              onClose();
              confirm({
                label: `Adding ${shortUsd(amount)} to ${what}`,
                about: p.id,
                effects: [...pay.effects, { t: "perp", perp: next }],
                tx: { kind: "perp", title: `Added margin to ${what}`, detail: `Liquidation now ${formatPrice(next.liqPrice)}`, amountUsd: amount, direction: "move", symbol: p.asset.toLowerCase(), gave: { label: pay.leaves, usd: amount }, got: { label: `${roomPct(next).toFixed(1)}% of room` }, feeUsd: pay.feeUsd, networks: pay.networks, why: `${pay.why} The liquidation price moved from ${formatPrice(p.liqPrice)} to ${formatPrice(next.liqPrice)}.`, next: { label: "Manage position", href: `/position?id=${p.id}` } },
              });
            }}
          >
            Add {shortUsd(amount)}
          </MainButton>
          <button type="button" onClick={() => setReview(false)} className={secondaryCls}>
            Change something
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-secondary">Adding margin moves your liquidation price further from the current price, so the position is less likely to close on its own.</p>
          <div aria-live="polite" className="rounded-card border border-border bg-raised p-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Liquidation price now</span>
              <span className={p.nearLiquidation ? "text-warning" : ""}>{formatPrice(p.liqPrice)}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-muted">After adding {shortUsd(amount)}</span>
              <span>{formatPrice(next.liqPrice)}</span>
            </div>
          </div>
          <Amounts values={[50, 100, 250]} value={amount} onChange={setAmount} />
          <PayWith plan={pay} onChange={setPayId} />
          <MainButton networks={pay.networks} onClick={() => setReview(true)}>
            Review adding {shortUsd(amount)}
          </MainButton>
        </div>
      )}
    </BottomSheet>
  );
}

// ---------- Reduce and close ----------

function CloseSheet({ p, data, all, onClose }: { p: Perp; data: Portfolio; all: boolean; onClose: () => void }) {
  const [share, setShare] = useState(all ? 100 : 50);
  const confirm = useConfirm();
  const r = reducePerp(p, share / 100);
  const to = creditPerps(data, r.getUsd);
  const what = `${p.asset} ${p.side.toLowerCase()}`;
  const full = share === 100;
  return (
    <BottomSheet open onClose={onClose} title={all ? `Close ${what}` : `Reduce ${what}`} inPhoneFrame>
      <div className="space-y-4">
        {!all && (
          <div role="radiogroup" aria-label="How much to close" className="grid grid-cols-3 gap-2">
            {[25, 50, 75].map((s) => (
              <button key={s} type="button" role="radio" aria-checked={s === share} onClick={() => setShare(s)} className={`min-h-[44px] rounded-pill border text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${s === share ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"}`}>
                {s}%
              </button>
            ))}
          </div>
        )}
        <ReviewDetails
          leavesLabel="You close"
          leaves={{ value: `${formatUsd(r.sizeUsd)} of ${p.asset}`, note: full ? "All of it" : `${formatUsd(r.next.sizeUsd)} stays open` }}
          arrivesLabel="You get back about"
          arrives={{ value: formatUsd(r.getUsd), note: `${formatUsd(r.marginUsd)} you put in, ${formatSignedUsd(r.pnlUsd)} result, less the fee. Goes to ${to.where}.` }}
          feeUsd={r.feeUsd}
          takes="A few seconds"
          risks={["The price can move before it closes, so you may get a little less.", ...(full ? [] : [`The rest still closes by itself at ${formatPrice(p.liqPrice)}. Less is at stake.`])]}
        />
        <MainButton
          networks={["Network A"]}
          onClick={() => {
            onClose();
            confirm({
              label: full ? `Closing ${what}` : `Reducing ${what}`,
              about: p.id,
              effects: [full ? { t: "perpClose", id: p.id } : { t: "perp", perp: r.next }, ...to.effects],
              tx: {
                kind: "perp",
                title: full ? `Closed ${what}` : `Reduced ${what} by ${share}%`,
                detail: `Result ${formatSignedUsd(r.pnlUsd)}`,
                amountUsd: r.getUsd,
                direction: "in",
                symbol: p.asset.toLowerCase(),
                gave: { label: `${formatUsd(r.sizeUsd)} ${what}` },
                got: { label: formatUsd(r.getUsd), usd: r.getUsd },
                feeUsd: r.feeUsd,
                networks: ["Network A"],
                why: `${r.pnlUsd === 0 ? "You broke even" : `You ${r.pnlUsd < 0 ? "lost" : "made"} ${formatUsd(Math.abs(r.pnlUsd))}`}${full ? "" : " on this part"}. What you got back went to ${to.where}.`,
                next: full ? { label: "Go to Trade", href: "/explore?room=trade" } : { label: "Manage position", href: `/position?id=${p.id}` },
              },
            });
          }}
        >
          {full ? "Close it" : `Close ${share}%`}
        </MainButton>
      </div>
    </BottomSheet>
  );
}

// ---------- Stop loss and take profit ----------

function StopSheet({ p, onClose, onDone }: { p: Perp; onClose: () => void; onDone: (msg: string) => void }) {
  const [g, setG] = useState({ stop: p.stopLoss ? String(p.stopLoss) : "", profit: p.takeProfit ? String(p.takeProfit) : "" });
  const record = useAppStore((s) => s.record);
  const mark = markOf(p.asset);
  const wrong = guardProblem(p, mark, g);
  const v = guardValues(g);
  const same = v.stopLoss === p.stopLoss && v.takeProfit === p.takeProfit;
  const save = () => {
    const what = `${p.asset} ${p.side.toLowerCase()}`;
    const text = [v.stopLoss ? `Stops at ${formatPrice(v.stopLoss)}` : "No stop loss", v.takeProfit ? `takes profit at ${formatPrice(v.takeProfit)}` : null].filter(Boolean).join(", ");
    record({
      effects: [{ t: "perp", perp: { ...p, ...v } }],
      tx: { kind: "perp", title: v.stopLoss || v.takeProfit ? `Set when ${what} closes` : `Removed the stop on ${what}`, detail: text, amountUsd: 0, direction: "move", symbol: p.asset.toLowerCase(), feeUsd: 0, networks: ["Network A"], why: v.stopLoss ? `If ${p.asset} reaches ${formatPrice(v.stopLoss)}, it closes for about ${formatSignedUsd(resultAt(p, v.stopLoss))}. Setting this is free.` : "Setting this is free. Nothing left your wallet.", next: { label: "Manage position", href: `/position?id=${p.id}` } },
    });
    onDone(`Saved. ${text}.`);
    onClose();
  };
  return (
    <BottomSheet open onClose={onClose} title="Stop loss and take profit" inPhoneFrame>
      <div className="space-y-4">
        <p className="text-sm text-secondary">
          {p.asset} is at {formatPrice(mark)}. These close the position for you, even when the app isn&apos;t open.
        </p>
        <Guards position={p} mark={mark} value={g} onChange={setG} />
        <p className="text-xs text-muted">If the price jumps, it may close a little past your stop loss. Free to set and change.</p>
        <MainButton problem={wrong ? { text: wrong } : null} onClick={same ? onClose : save}>
          {same ? "Keep it as it is" : "Save"}
        </MainButton>
      </div>
    </BottomSheet>
  );
}

// ---------- The account ----------

function PerpsAccount({ data, spend }: { data: Portfolio; spend: Portfolio }) {
  const money = useMoney();
  const privacy = useAppStore((s) => s.privacyMode);
  const [out, setOut] = useState(false);
  if (!data.perps) return <EmptyState title="No perps yet" body="A perp uses borrowed funds, so gains and losses both get bigger. You can lose all you put in." action={{ label: "See what they are", href: "/explore?room=trade&kind=perps" }} />;
  const free = spend.perps?.cashUsd ?? 0;
  return (
    <>
      <section aria-label="Free margin">
        <p className="text-sm text-muted">Free to use or take out</p>
        <p className="font-display text-4xl font-semibold tabular-nums">{money(free)}</p>
      </section>
      {free > 0 && (
        <button type="button" onClick={() => setOut(true)} className={secondaryCls}>
          Move to my wallet
        </button>
      )}
      {data.perps.positions.map((p) => (
        <PositionCard key={p.id} variant="perp" position={p} markPrice={markOf(p.asset)} privacy={privacy} href={`/position?id=${p.id}`} />
      ))}
      {data.perps.positions.length === 0 && <p className="text-sm text-secondary">No open positions.</p>}
      {out && <OutSheet free={free} onClose={() => setOut(false)} />}
    </>
  );
}

const OUT_FEE = 0.05;

function OutSheet({ free, onClose }: { free: number; onClose: () => void }) {
  const [raw, setRaw] = useState(String(free));
  const confirm = useConfirm();
  const usd = parseFloat(raw) || 0;
  const get = Math.max(0, Math.round((usd - OUT_FEE) * 100) / 100);
  const problem: Problem | null =
    usd > free
      ? { text: `You have ${formatUsd(free)} free. The rest is holding up open positions.`, fix: { label: `Move ${formatUsd(free)}`, run: () => setRaw(String(free)) } }
      : usd < 1
        ? { text: "The least you can move is $1." , fix: { label: "Move $1", run: () => setRaw("1") } }
        : null;
  return (
    <BottomSheet open onClose={onClose} title="Move to my wallet" inPhoneFrame>
      <div className="space-y-4">
        <AmountBox label="Amount" value={raw} onChange={setRaw} token={{ symbol: "usdc", ticker: "USDC" }} invalid={!!problem} />
        <ReviewDetails
          leavesLabel="Leaves perps account"
          leaves={{ value: formatUsd(usd) }}
          arrivesLabel="You get"
          arrives={{ value: `${get.toFixed(2)} USDC`, note: "In your wallet, on Network A" }}
          feeUsd={OUT_FEE}
          feeNote="Taken off the amount."
          takes="About 1 minute"
          risks={["With less free margin, you have less to add if a position gets close to liquidation."]}
        />
        <MainButton
          networks={["Network A"]}
          problem={problem}
          onClick={() => {
            onClose();
            confirm({
              label: `Moving ${formatUsd(usd)} to your wallet`,
              effects: [{ t: "perpsCash", usd: -usd }, { t: "token", symbol: "usdc", network: "Network A", qty: get }],
              tx: { kind: "deposit", title: "Moved out of perps", detail: "To your wallet · Network A", amountUsd: get, direction: "move", symbol: "usdc", gave: { label: `${formatUsd(usd)} free margin`, usd }, got: { label: `${get.toFixed(2)} USDC`, usd: get, network: "Network A" }, feeUsd: OUT_FEE, networks: ["Network A"], why: "The perps account holds only dollars, so the network fee came off the amount.", next: { label: "See USDC", href: "/token/usdc" } },
            });
          }}
        >
          Move {formatUsd(usd)}
        </MainButton>
      </div>
    </BottomSheet>
  );
}
