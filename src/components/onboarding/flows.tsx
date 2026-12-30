"use client";

import { useEffect, useState, type ReactNode } from "react";
import { InfoIcon } from "@/components/icons";
import { OnboardingShell } from "@/components/onboarding/OnboardingShell";
import {
  ChoiceGroup,
  PrimaryButton,
  ReviewCard,
  ReviewRow,
  WhatHomeShows,
  scrollPhoneToTop,
} from "@/components/onboarding/parts";
import { Fresh, MainButton, Risks, secondaryCls } from "@/components/flow/kit";
import type { TxDraft } from "@/lib/ledger";
import { useAppStore } from "@/lib/store";
import { formatUsd } from "@/lib/format";
import {
  MARKETS,
  MUSD_BASE_APY,
  PAY_METHODS,
  TRADE_ASSETS,
  firstMoveDraft,
  formatAssetQty,
  payoutIfYes,
  tradeQuote,
  type FirstMove,
  type MarketId,
  type PayMethod,
  type TradeAsset,
} from "@/lib/firstMove";

/** "$50" for whole dollars, "$12.50" otherwise. */
const usd = (n: number) => formatUsd(n).replace(/\.00$/, "");

/** Completing a path: send it on its way, then show what Home will look like. */
function useComplete() {
  const startTx = useAppStore((s) => s.startTx);
  const [done, setDone] = useState<{ draft: TxDraft; id: string } | null>(null);
  const [step, setStep] = useState<"choose" | "review">("choose");
  const complete = (move: FirstMove) => {
    const draft = firstMoveDraft(move);
    setDone({ draft, id: startTx(draft) });
    scrollPhoneToTop();
  };
  const go = (s: "choose" | "review") => {
    setStep(s);
    scrollPhoneToTop();
  };
  return { done, complete, step, go };
}

/** Review step for a first move: the numbers, then confirm or go back. */
function ConfirmStep({ children, label, risks, onConfirm, onBack }: { children: ReactNode; label: string; risks: string[]; onConfirm: () => void; onBack: () => void }) {
  return (
    <>
      <ReviewCard>{children}</ReviewCard>
      <Risks items={risks} />
      <div className="flex flex-col gap-2">
        <MainButton onClick={onConfirm}>{label}</MainButton>
        <button type="button" onClick={onBack} className={secondaryCls}>
          Change something
        </button>
      </div>
    </>
  );
}

// ---------- Save ----------

type SaveChoice = "25" | "50" | "100" | "other";
const MIN_BUY = 5;
const MAX_BUY = 1000;

/** Variable APY, nudged every few seconds so the review shows it live. */
function useLiveApy(base: number) {
  const [apy, setApy] = useState(base);
  useEffect(() => {
    const id = setInterval(() => {
      setApy((a) => {
        const next = a + (Math.random() - 0.5) * 0.06;
        return Math.min(base + 0.2, Math.max(base - 0.2, Math.round(next * 100) / 100));
      });
    }, 2500);
    return () => clearInterval(id);
  }, [base]);
  return apy;
}

export function SaveFlow() {
  return (
    <Fresh>
      <Save />
    </Fresh>
  );
}

function Save() {
  const [choice, setChoice] = useState<SaveChoice>("50");
  const [other, setOther] = useState("");
  const [method, setMethod] = useState<PayMethod>("apple");
  const apy = useLiveApy(MUSD_BASE_APY);
  const { done, complete, step, go } = useComplete();

  const amount = choice === "other" ? parseFloat(other) || 0 : Number(choice);
  const error =
    choice === "other" && (amount < MIN_BUY || amount > MAX_BUY)
      ? `Enter an amount from ${usd(MIN_BUY)} to ${usd(MAX_BUY)}.`
      : null;

  return (
    <OnboardingShell
      title={done ? "Saving started" : "Start saving"}
      intro={done ? "Your digital dollars will start earning once they arrive." : "Buy mUSD, a digital dollar, and earn on it in your Money account."}
    >
      {done ? (
        <WhatHomeShows {...done} />
      ) : step === "review" ? (
        <ConfirmStep
          label={`Buy ${usd(amount)} of mUSD`}
          onBack={() => go("choose")}
          onConfirm={() => complete({ kind: "save", amountUsd: amount, method })}
          risks={["The rate can go down, and nobody promises it.", "mUSD aims to stay worth $1, but it could fall below.", "This is not a bank account and is not insured."]}
        >
          <ReviewRow label="You pay" value={`${formatUsd(amount)} with ${PAY_METHODS.find((m) => m.id === method)!.label}`} />
          <ReviewRow label="You get" value={`${amount.toFixed(2)} mUSD`} note="1 mUSD aims to stay worth $1." emphasis />
          <ReviewRow label="Total fee" value="No fee" />
          <ReviewRow
            label="Earning now"
            value={
              <span className="inline-flex items-center gap-2">
                <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-gain motion-reduce:animate-none" />
                <span aria-live="off">{apy.toFixed(2)}% a year</span>
              </span>
            }
            note="It changes with market rates and can go down."
          />
          <ReviewRow label="Takes" value={method === "bank" ? "1 to 3 days" : "About a minute"} />
        </ConfirmStep>
      ) : (
        <>
          <ChoiceGroup<SaveChoice>
            legend="How much?"
            name="save-amount"
            value={choice}
            onChange={setChoice}
            options={[
              { value: "25", label: "$25" },
              { value: "50", label: "$50" },
              { value: "100", label: "$100" },
              { value: "other", label: "Other" },
            ]}
          />
          {choice === "other" && (
            <div className="-mt-3">
              <label htmlFor="save-other" className="sr-only">
                Other amount in dollars
              </label>
              <div className="flex min-h-[52px] items-center gap-1 rounded-card border border-border bg-raised px-3 focus-within:border-accent">
                <span className="text-muted">$</span>
                <input
                  id="save-other"
                  inputMode="decimal"
                  autoFocus
                  value={other}
                  onChange={(e) => setOther(e.target.value.replace(/[^0-9.]/g, ""))}
                  aria-invalid={!!error && other !== ""}
                  aria-describedby="save-other-help"
                  placeholder="Amount"
                  className="w-full bg-transparent font-display text-xl text-fg placeholder:text-muted focus:outline-none"
                />
              </div>
              <p id="save-other-help" className={`mt-1 text-sm ${error && other ? "text-loss" : "text-muted"}`}>
                {error && other ? error : `From ${usd(MIN_BUY)} to ${usd(MAX_BUY)}`}
              </p>
            </div>
          )}

          <ChoiceGroup<PayMethod>
            legend="Pay with"
            name="save-method"
            value={method}
            onChange={setMethod}
            columns={3}
            options={PAY_METHODS.map((m) => ({ value: m.id, label: m.label, hint: m.hint }))}
          />

          <ul className="space-y-2 text-xs text-muted">
            <li>mUSD is a digital dollar. It is not a bank account and is not insured.</li>
            <li>The rate changes and is not guaranteed.</li>
          </ul>
          <PrimaryButton onClick={() => !error && amount > 0 && go("review")}>Review</PrimaryButton>
        </>
      )}
    </OnboardingShell>
  );
}

// ---------- Trade ----------

type TradeAmount = "10" | "20" | "50";

export function TradeFlow() {
  return (
    <Fresh>
      <Trade />
    </Fresh>
  );
}

function Trade() {
  const [asset, setAsset] = useState<TradeAsset>("eth");
  const [amt, setAmt] = useState<TradeAmount>("20");
  const { done, complete, step, go } = useComplete();
  const amount = Number(amt);
  const q = tradeQuote(asset, amount);

  return (
    <OnboardingShell
      title={done ? "Swap on its way" : "Make your first trade"}
      intro={done ? "Your tokens will show on Home in a few seconds." : "Pick a token and an amount. We find the best price and handle the network."}
    >
      {done ? (
        <WhatHomeShows {...done} />
      ) : step === "review" ? (
        <ConfirmStep
          label={`Swap ${usd(amount)} for ${q.asset.ticker}`}
          onBack={() => go("choose")}
          onConfirm={() => complete({ kind: "trade", amountUsd: amount, asset })}
          risks={asset === "usdc" ? ["USDC aims to stay worth $1, but it could fall below."] : ["The price can move before it completes, so you may get slightly less.", `${q.asset.ticker} can lose value. Only put in what you can afford to lose.`]}
        >
          <ReviewRow label="You pay" value={formatUsd(amount)} />
          <ReviewRow label="You get about" value={formatAssetQty(q.qty, q.asset.priceUsd, q.asset.ticker)} note={`About ${formatUsd(q.valueUsd)} at today's price.`} emphasis />
          <ReviewRow label="Total fee" value={formatUsd(amount - q.valueUsd)} note="Already taken off what you get. The network fee is paid for you." />
          <ReviewRow label="Takes" value="A few seconds" />
        </ConfirmStep>
      ) : (
        <>
          <ChoiceGroup<TradeAsset>
            legend="What do you want?"
            name="trade-asset"
            layout="card"
            value={asset}
            onChange={setAsset}
            options={TRADE_ASSETS.map((a) => ({ value: a.id, label: a.name, hint: a.tag }))}
          />

          <ChoiceGroup<TradeAmount>
            legend="How much?"
            name="trade-amount"
            columns={3}
            value={amt}
            onChange={setAmt}
            options={[
              { value: "10", label: "$10" },
              { value: "20", label: "$20" },
              { value: "50", label: "$50" },
            ]}
          />

          <PrimaryButton onClick={() => go("review")}>Review</PrimaryButton>
        </>
      )}
    </OnboardingShell>
  );
}

// ---------- Predict ----------

type Stake = "5" | "10" | "25";

export function PredictFlow() {
  return (
    <Fresh>
      <Predict />
    </Fresh>
  );
}

function Predict() {
  const [marketId, setMarketId] = useState<MarketId>("49ers");
  const [stakeChoice, setStakeChoice] = useState<Stake>("10");
  const { done, complete, step, go } = useComplete();
  const market = MARKETS.find((m) => m.id === marketId)!;
  const stake = Number(stakeChoice);
  const payout = payoutIfYes(stake, market.priceCents);
  const shares = stake / (market.priceCents / 100);

  return (
    <OnboardingShell
      title={done ? "Prediction placed" : "Make your first prediction"}
      intro={done ? "Your position will show on Home in a few seconds." : "Buy Yes on a real-world outcome. If it happens, each share pays $1."}
    >
      {done ? (
        <WhatHomeShows {...done} />
      ) : step === "review" ? (
        <ConfirmStep
          label={`Place ${usd(stake)} on Yes`}
          onBack={() => go("choose")}
          onConfirm={() => complete({ kind: "predict", stakeUsd: stake, marketId })}
          risks={["If it doesn't happen, you lose everything you put in.", "You can sell before it closes, but the price may be lower than what you paid."]}
        >
          <ReviewRow label="You pay" value={formatUsd(stake)} note={market.title} />
          <ReviewRow label="You get" value={`${shares.toFixed(2)} Yes shares`} note={`At ${market.priceCents}¢ each. Each pays $1 if Yes.`} emphasis />
          <ReviewRow label="If Yes" value={<span className="text-gain">about {formatUsd(payout)}</span>} />
          <ReviewRow label="If No" value={<span className="text-loss">{formatUsd(0)}</span>} />
          <ReviewRow label="Total fee" value="No fee" note="The network fee is paid for you." />
          <ReviewRow label="Takes" value="A few seconds" />
        </ConfirmStep>
      ) : (
        <>
          <ChoiceGroup<MarketId>
            legend="Pick a market"
            name="predict-market"
            layout="card"
            value={marketId}
            onChange={setMarketId}
            options={MARKETS.map((m) => ({
              value: m.id,
              label: m.title,
              hint: `Market thinks ${m.priceCents}% likely`,
              badge: `Yes ${m.priceCents}¢`,
            }))}
          />

          <ChoiceGroup<Stake>
            legend="How much?"
            name="predict-stake"
            columns={3}
            value={stakeChoice}
            onChange={setStakeChoice}
            options={[
              { value: "5", label: "$5" },
              { value: "10", label: "$10" },
              { value: "25", label: "$25" },
            ]}
          />

          <p className="flex gap-2 rounded-card border border-border p-3 text-xs text-muted">
            <InfoIcon size={16} className="shrink-0 text-muted" />
            5-minute markets are not offered in your first session. They move too fast to start with.
          </p>

          <PrimaryButton onClick={() => go("review")}>Review</PrimaryButton>
        </>
      )}
    </OnboardingShell>
  );
}
