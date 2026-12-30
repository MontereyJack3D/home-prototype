"use client";

import { useState } from "react";
import { useSpendable } from "@/lib/balanceService";
import { formatPrice, formatUsd, shortUsd } from "@/lib/format";
import type { MarketInfo } from "@/lib/market";
import { liqFor, openPerp, planMargin, resultAt, tradeFee, type PerpSide } from "@/lib/perps";
import { useAppStore, usePersona } from "@/lib/store";
import { BottomSheet } from "@/components/BottomSheet";
import { ChevronDownIcon } from "@/components/icons";
import { cleanAmount, MainButton, ReviewDetails, secondaryCls, useConfirm, type Problem } from "@/components/flow/kit";
import { PayWith } from "@/components/flow/PayWith";
import { ReviewRow } from "@/components/onboarding/parts";
import { Amounts } from "@/components/explore/parts";
import { guardProblem, Guards, guardValues, type GuardText } from "./Guards";
import { PerpCheck } from "./PerpCheck";

const LEVERS = [2, 5, 10];
const MIN_USD = 5;

/**
 * Opens on the lowest leverage and says, in dollars and percent, what would close the trade.
 * Someone who has never traded perps sees the lesson first, and a short check before the review.
 */
export function PerpTicket({ market, startSide, experienced, onClose }: { market: MarketInfo | null; startSide: PerpSide; experienced: boolean; onClose: () => void }) {
  const [side, setSide] = useState<PerpSide>(startSide);
  const [lever, setLever] = useState(2);
  const [raw, setRaw] = useState("25");
  const [guards, setGuards] = useState<GuardText>({ stop: "", profit: "" });
  const [showGuards, setShowGuards] = useState(false);
  const [step, setStep] = useState<"ticket" | "check" | "review">("ticket");
  const [payId, setPayId] = useState<string | null>(null);
  const [feeId, setFeeId] = useState<string | null>(null);
  const ready = usePersona((p) => p.perpsReady);
  const patch = useAppStore((s) => s.patch);
  const spend = useSpendable();
  const confirm = useConfirm();
  if (!market || !spend) return null;

  const mark = market.priceUsd;
  const amount = parseFloat(raw) || 0;
  const long = side === "Long";
  const sizeUsd = amount * lever;
  const liq = liqFor(side, mark, lever);
  const roomPct = 95 / lever;
  const room = `${roomPct.toFixed(roomPct < 10 ? 1 : 0)}%`;
  const fee = tradeFee(sizeUsd);
  const pay = planMargin(spend, amount, fee, payId, feeId);
  const wrong = guardProblem({ side, sizeUsd, entryPrice: mark, liqPrice: liq }, mark, guards);
  const problem: Problem | null =
    amount < MIN_USD
      ? { text: `The least you can put in is ${shortUsd(MIN_USD)}.`, fix: { label: `Make it ${shortUsd(MIN_USD)}`, run: () => setRaw(String(MIN_USD)) } }
      : wrong
        ? { text: wrong, fix: { label: "Turn both off", run: () => setGuards({ stop: "", profit: "" }) } }
        : null;
  const name = `${market.ticker} ${side.toLowerCase()} at ${lever}x`;

  // Any change to the trade clears prices that were picked for the old one.
  const change = (fn: () => void) => {
    fn();
    setGuards({ stop: "", profit: "" });
  };

  const open = () => {
    const perp = openPerp(market.ticker, side, amount, lever, guardValues(guards));
    onClose();
    confirm({
      label: `Opening ${name}`,
      about: perp.id,
      effects: [...pay.effects, { t: "perp", perp }],
      tx: {
        kind: "perp",
        title: `Opened ${market.ticker} ${side.toLowerCase()}`,
        detail: `${lever}x · ${shortUsd(sizeUsd)} position`,
        amountUsd: amount,
        direction: "move",
        symbol: market.symbol,
        gave: { label: pay.leaves, usd: amount + pay.feeUsd },
        got: { label: `${shortUsd(sizeUsd)} ${name}`, usd: sizeUsd },
        feeUsd: pay.feeUsd,
        networks: pay.networks,
        why: `${pay.why} It closes by itself at ${formatPrice(liq)}.`,
        next: { label: "Manage position", href: `/position?id=${perp.id}` },
      },
    });
  };

  const title = step === "check" ? "Before your first perp" : step === "review" ? "Review" : `${market.ticker} perp`;
  return (
    <BottomSheet open onClose={onClose} title={title} inPhoneFrame>
      {step === "check" ? (
        <PerpCheck
          onPass={() => {
            patch({ perpsReady: true });
            setStep("review");
          }}
        />
      ) : step === "review" ? (
        <div className="space-y-4">
          <ReviewDetails
            leavesLabel="You put in"
            leaves={{ value: pay.leaves, note: `${formatUsd(amount)} margin, plus fees` }}
            arrivesLabel="You open"
            arrives={{ value: `${shortUsd(sizeUsd)} ${market.ticker} ${side.toLowerCase()}`, note: `At about ${formatPrice(mark)}. It gains if ${market.ticker} goes ${long ? "up" : "down"}.` }}
            feeUsd={pay.feeUsd}
            feeNote={`${formatUsd(fee)} of it is the trading fee.`}
            fee={pay.fee}
            onFee={setFeeId}
            takes="A few seconds"
            risks={[`If ${market.ticker} ${long ? "falls" : "rises"} ${room}, the trade closes and you lose all ${formatUsd(amount)}.`, "Prices can jump past a stop loss, so it may close at a worse price."]}
          >
            <ReviewRow label="Closes by itself at" value={formatPrice(liq)} note={`${long ? "Down" : "Up"} ${room} from now. This is your liquidation price.`} />
            <ReviewRow label="Stop loss" value={guards.stop ? formatPrice(parseFloat(guards.stop)) : "Off"} note={guards.stop ? `Limits the loss to about ${formatUsd(Math.abs(resultAt({ side, sizeUsd, entryPrice: mark }, parseFloat(guards.stop))))}` : undefined} />
            {guards.profit && <ReviewRow label="Take profit" value={formatPrice(parseFloat(guards.profit))} />}
          </ReviewDetails>
          <MainButton networks={pay.networks} onClick={open}>
            Open {name}
          </MainButton>
          <button type="button" onClick={() => setStep("ticket")} className={secondaryCls}>
            Change something
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-secondary">
            {experienced
              ? `You're choosing a ${side.toLowerCase()}: it gains if ${market.ticker} goes ${long ? "up" : "down"}.`
              : `New to perps? You put in some of your own and borrow the rest. Gains and losses both get bigger. This example gains if ${market.ticker} goes ${long ? "up" : "down"}.`}
          </p>
          <Pills label="Direction" options={["Long", "Short"] as const} value={side} show={(s) => s} onChange={(s) => change(() => setSide(s))} />
          <div>
            <p className="mb-2 text-sm font-medium">You put in</p>
            <Amounts values={[10, 25, 50]} value={amount} onChange={(n) => setRaw(String(n))} />
            <label className="mt-2 flex min-h-[44px] items-center gap-2 rounded-card border border-border bg-raised px-3 text-sm focus-within:border-accent">
              <span className="text-muted">Another amount</span>
              <span className="ml-auto text-muted">$</span>
              <input inputMode="decimal" autoComplete="off" value={raw} onChange={(e) => setRaw(cleanAmount(e.target.value))} className="w-20 bg-transparent text-right font-display text-fg focus:outline-none" />
            </label>
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Leverage</p>
            <Pills label="Leverage" options={LEVERS} value={lever} show={(l) => `${l}x`} onChange={(l) => change(() => setLever(l))} />
          </div>
          <div aria-live="polite" className="rounded-card border border-warning/40 bg-warning/10 p-4">
            <p className="font-display text-base font-semibold">
              A {room} {long ? "drop" : "rise"} would cost you all {shortUsd(amount)}
            </p>
            <p className="mt-1 text-sm text-secondary">
              If {market.ticker} {long ? "falls" : "rises"} to {formatPrice(liq >= 1000 ? Math.round(liq) : liq)}, the trade closes by itself. That&apos;s your liquidation price.
            </p>
            <div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-raised">
              <div className="h-full rounded-full bg-warning transition-[width] motion-reduce:transition-none" style={{ width: `${roomPct}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted">Room to {long ? "fall" : "rise"} before it closes. More leverage, less room.</p>
          </div>
          <div>
            <button type="button" aria-expanded={showGuards} onClick={() => setShowGuards((v) => !v)} className="flex min-h-[44px] w-full items-center justify-between text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent">
              Stop loss and take profit
              <span className="flex items-center gap-2 text-muted">
                {guards.stop || guards.profit ? "On" : "Optional"}
                <ChevronDownIcon size={16} className={showGuards ? "rotate-180" : ""} />
              </span>
            </button>
            {showGuards && <Guards position={{ side, sizeUsd, entryPrice: mark, liqPrice: liq }} mark={mark} value={guards} onChange={setGuards} />}
          </div>
          <PayWith plan={pay} onChange={setPayId} />
          <MainButton networks={pay.networks} problem={problem} onClick={() => setStep(ready ? "review" : "check")}>
            Review {shortUsd(amount)} at {lever}x
          </MainButton>
        </div>
      )}
    </BottomSheet>
  );
}

function Pills<T extends string | number>({ label, options, value, show, onChange }: { label: string; options: readonly T[]; value: T; show: (v: T) => string; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className={`grid gap-2 ${options.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
      {options.map((o) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={o === value}
          onClick={() => onChange(o)}
          className={`min-h-[44px] rounded-pill border text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${o === value ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"}`}
        >
          {show(o)}
        </button>
      ))}
    </div>
  );
}
