"use client";

import { useEffect, useState } from "react";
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
import { useAppStore } from "@/lib/store";
import { useBalanceStore } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";
import {
  MARKETS,
  MUSD_BASE_APY,
  PAY_METHODS,
  TRADE_ASSETS,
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

/** Completing a path: become a Holder that owns this first move, then show the done card. */
function useComplete() {
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const primeFirstMove = useBalanceStore((s) => s.primeFirstMove);
  const [done, setDone] = useState<FirstMove | null>(null);
  const complete = (move: FirstMove) => {
    primeFirstMove(move);
    completeOnboarding(move);
    setDone(move);
    scrollPhoneToTop();
  };
  return { done, complete };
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
  const [choice, setChoice] = useState<SaveChoice>("50");
  const [other, setOther] = useState("");
  const [method, setMethod] = useState<PayMethod>("apple");
  const apy = useLiveApy(MUSD_BASE_APY);
  const { done, complete } = useComplete();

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
        <WhatHomeShows move={done} />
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

          <ReviewCard>
            <ReviewRow label="You pay" value={amount > 0 ? formatUsd(amount) : "Choose an amount"} />
            <ReviewRow
              label="Fee"
              value="Shown before you pay"
              note="Set by the payment provider. Bank is usually the cheapest."
            />
            <ReviewRow
              label="You get about"
              value={`${amount.toFixed(2)} mUSD`}
              note="1 mUSD aims to stay worth $1."
              emphasis
            />
            <ReviewRow
              label="Earning now"
              value={
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-gain motion-reduce:animate-none" />
                  <span aria-live="off">{apy.toFixed(2)}% APY</span>
                </span>
              }
              note="APY is the yearly rate, with earnings added in. It changes with market rates and can go down."
            />
          </ReviewCard>

          <ul className="space-y-2 text-xs text-muted">
            <li>mUSD is a digital dollar. It is not a bank account and is not insured.</li>
            <li>The rate is not guaranteed. You can take your money out any time.</li>
            <li>Card and Apple Pay purchases are handled by a payment partner.</li>
          </ul>

          <PrimaryButton
            onClick={() => {
              if (error || amount <= 0) return;
              complete({ kind: "save", amountUsd: amount, method, apyPct: apy, at: Date.now() });
            }}
          >
            Buy {amount > 0 ? usd(amount) : ""} of mUSD
          </PrimaryButton>
        </>
      )}
    </OnboardingShell>
  );
}

// ---------- Trade ----------

type TradeAmount = "10" | "20" | "50";

export function TradeFlow() {
  const [asset, setAsset] = useState<TradeAsset>("eth");
  const [amt, setAmt] = useState<TradeAmount>("20");
  const { done, complete } = useComplete();
  const amount = Number(amt);
  const q = tradeQuote(asset, amount);

  return (
    <OnboardingShell
      title={done ? "Swap on its way" : "Make your first trade"}
      intro={done ? "Your tokens will show on Home in a few seconds." : "Pick a token and an amount. We find the best price and handle the network."}
    >
      {done ? (
        <WhatHomeShows move={done} />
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

          <ReviewCard>
            <ReviewRow label="You pay" value={formatUsd(amount)} />
            <ReviewRow
              label="You get about"
              value={formatAssetQty(q.qty, q.asset.priceUsd, q.asset.ticker)}
              note={`About ${formatUsd(q.valueUsd)} at today's price.`}
              emphasis
            />
            <ReviewRow label="Network fee" value={<span className="text-gain">Paid for you</span>} />
            <ReviewRow
              label="Route"
              value="Best price, network handled"
              note="We compare prices and pick the network. You don't need to choose."
            />
          </ReviewCard>

          <PrimaryButton
            onClick={() => complete({ kind: "trade", amountUsd: amount, asset, at: Date.now() })}
          >
            Swap {usd(amount)} for {q.asset.ticker}
          </PrimaryButton>
        </>
      )}
    </OnboardingShell>
  );
}

// ---------- Predict ----------

type Stake = "5" | "10" | "25";

export function PredictFlow() {
  const [marketId, setMarketId] = useState<MarketId>("49ers");
  const [stakeChoice, setStakeChoice] = useState<Stake>("10");
  const { done, complete } = useComplete();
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
        <WhatHomeShows move={done} />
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

          <ReviewCard>
            <ReviewRow label="You stake" value={formatUsd(stake)} />
            <ReviewRow
              label="Price"
              value={`Yes at ${market.priceCents}¢`}
              note={`You get about ${shares.toFixed(2)} shares. Each pays $1 if Yes.`}
            />
            <ReviewRow label="If Yes" value={<span className="text-gain">about {formatUsd(payout)}</span>} emphasis />
            <ReviewRow label="If No" value={<span className="text-loss">{formatUsd(0)}</span>} note="You can lose everything you stake." />
          </ReviewCard>

          <p className="flex gap-2 rounded-card border border-border p-3 text-xs text-muted">
            <InfoIcon size={16} className="shrink-0 text-muted" />
            5-minute markets are not offered in your first session. They move too fast to start with.
          </p>

          <PrimaryButton
            onClick={() => complete({ kind: "predict", stakeUsd: stake, marketId, at: Date.now() })}
          >
            Place {usd(stake)} on Yes
          </PrimaryButton>
        </>
      )}
    </OnboardingShell>
  );
}
