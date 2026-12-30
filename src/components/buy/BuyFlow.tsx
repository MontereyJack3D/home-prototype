"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { usePortfolio } from "@/lib/balanceService";
import { useAppStore } from "@/lib/store";
import { formatUsd, pnlColor, shortUsd } from "@/lib/format";
import { buyDraft, MUSD_BASE_APY, PAY_METHODS, type PayMethod } from "@/lib/firstMove";
import {
  BUY_MAX_USD,
  BUY_MIN_USD,
  BUYABLE,
  buyQuote,
  formatTokenQty,
  marketBySymbol,
  MARKET,
  type MarketInfo,
} from "@/lib/market";
import { BottomSheet } from "@/components/BottomSheet";
import { ConditionBanner } from "@/components/ConditionNotice";
import { FlowPage, Fresh, MainButton, ReviewDetails, useConfirm, type Problem } from "@/components/flow/kit";
import { scrollPhoneToTop } from "@/components/onboarding/parts";
import { TokenAvatar } from "@/components/TokenRow";
import { SwitchRow } from "@/components/ui/Switch";
import { BackHeader } from "@/components/ui/BackHeader";
import { CheckIcon, ChevronDownIcon, ChevronRightIcon, CloseIcon, SearchIcon } from "@/components/icons";

/**
 * Buy, from any entry point. With ?token= it opens straight on the amount for
 * that token (from a token page). Without it, the user picks a token first
 * (from Add funds, the shortcut row or the + menu).
 */
export function BuyFlow() {
  const symbol = useSearchParams().get("token");
  const market = symbol ? marketBySymbol(symbol) : undefined;
  const start = useSearchParams().get("amount") ?? "50";
  return <Fresh>{market ? <BuyAmount key={market.symbol} m={market} start={start} /> : <TokenPicker />}</Fresh>;
}

// ---------- Pick a token ----------

function TokenPicker() {
  const router = useRouter();
  const { data } = usePortfolio();
  const [q, setQ] = useState("");
  const query = q.trim().toLowerCase();
  const list = BUYABLE.map((s) => MARKET.find((m) => m.symbol === s)!).filter(
    (m) => !query || `${m.name} ${m.ticker}`.toLowerCase().includes(query),
  );
  const heldUsd = (s: string) => data?.tokens.find((t) => t.symbol === s)?.valueUsd;

  return (
    <>
      <BackHeader title="Buy" subtitle="Pick what to buy" center />
      <main className="flex flex-col gap-4 px-4 pb-8">
        <label className="flex min-h-[48px] items-center gap-2 rounded-pill border border-border bg-raised px-4 focus-within:border-accent">
          <SearchIcon size={18} className="shrink-0 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search tokens"
            placeholder="Search by name or symbol"
            autoComplete="off"
            className="w-full bg-transparent text-fg placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="-mr-3 flex h-[44px] w-[44px] items-center justify-center text-muted hover:text-fg">
              <CloseIcon size={16} />
            </button>
          )}
        </label>

        {list.length === 0 ? (
          <p className="py-6 text-center text-sm text-secondary">No token matches &ldquo;{q}&rdquo;.</p>
        ) : (
          <ul className="-mx-2">
            {list.map((m) => {
              const held = heldUsd(m.symbol);
              const sub =
                m.symbol === "musd"
                  ? `Earns about ${MUSD_BASE_APY.toFixed(1)}% in Money`
                  : held !== undefined
                    ? `${m.ticker} · you have ${formatUsd(held)}`
                    : m.ticker;
              return (
                <li key={m.symbol}>
                  <button
                    type="button"
                    onClick={() => router.push(`/buy?token=${m.symbol}`)}
                    className="flex min-h-[64px] w-full items-center gap-3 rounded-card px-2 py-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <TokenAvatar symbol={m.symbol} ticker={m.ticker} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{m.name}</span>
                      <span className={`block truncate text-sm ${m.symbol === "musd" ? "text-gain" : "text-muted"}`}>{sub}</span>
                    </span>
                    <span className="text-right">
                      <span className="block font-display">{formatUsd(m.priceUsd)}</span>
                      {!m.stable && (
                        <span className={`block text-sm ${pnlColor(m.changePct["1D"])}`}>
                          {m.changePct["1D"] > 0 ? "+" : ""}
                          {m.changePct["1D"].toFixed(2)}%
                        </span>
                      )}
                    </span>
                    <ChevronRightIcon size={16} className="text-muted" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}

// ---------- Amount and payment ----------

const QUICK = [25, 50, 100, 250];
const ARRIVES: Record<PayMethod, string> = {
  apple: "In about a minute",
  card: "In about a minute",
  bank: "In 1 to 3 days",
};

function BuyAmount({ m, start }: { m: MarketInfo; start: string }) {
  const confirmTx = useConfirm();
  const recordUse = useAppStore((s) => s.recordUse);
  const [reviewing, setReviewing] = useState(false);

  const [raw, setRaw] = useState(start);
  const [method, setMethod] = useState<PayMethod>("apple");
  const [network, setNetwork] = useState(m.networks[0]);
  const [picking, setPicking] = useState(false);
  const [allowed, setAllowed] = useState(!m.rwa);

  const amount = parseFloat(raw) || 0;
  const q = buyQuote(m, amount, method);
  const problem: Problem | null =
    amount < BUY_MIN_USD
      ? { text: `The least you can buy is ${formatUsd(BUY_MIN_USD)}.`, fix: { label: `Make it ${shortUsd(BUY_MIN_USD)}`, run: () => setRaw(String(BUY_MIN_USD)) } }
      : amount > BUY_MAX_USD
        ? { text: `The most you can buy at once is ${formatUsd(BUY_MAX_USD)}.`, fix: { label: `Make it ${shortUsd(BUY_MAX_USD)}`, run: () => setRaw(String(BUY_MAX_USD)) } }
        : !allowed
          ? { text: "Turn on \"I'm allowed to buy this\" above to continue." }
          : null;
  const pm = PAY_METHODS.find((p) => p.id === method)!;
  const label = shortUsd(amount);
  const money = m.symbol === "musd";

  const confirm = () => {
    recordUse("buy");
    confirmTx(buyDraft(m, amount, method, network));
  };

  if (reviewing)
    return (
      <FlowPage
        title="Review"
        subtitle={`Buy ${m.ticker}`}
        onBack={() => setReviewing(false)}
        footer={
          <MainButton onClick={confirm} networks={[network]}>
            Buy {label} of {m.ticker}
          </MainButton>
        }
      >
        <ConditionBanner />
        <ReviewDetails
          leavesLabel="You pay"
          leaves={{ value: formatUsd(amount), note: `With ${pm.label}` }}
          arrives={{ value: formatTokenQty(q.qty, m), note: money ? "Goes to your Money account, where it earns." : `Worth about ${formatUsd(q.valueUsd)}, on ${network}.` }}
          feeUsd={q.feeUsd}
          feeNote={q.feeUsd > 0 ? "Already taken off what you get. The network fee is included." : "Digital dollars are made one for one."}
          takes={ARRIVES[method].replace("In a", "A").replace("In 1", "1")}
          risks={
            money
              ? ["mUSD aims to stay worth $1, but it could fall below.", "It is not a bank account and is not insured.", "The rate it earns can change."]
              : m.stable
                ? [`${m.ticker} aims to stay worth $1, but it could fall below.`]
                : m.rwa
                  ? ["You own a token that follows a price, not the thing itself. If the company behind it fails, you could lose it.", "Its price can fall."]
                  : ["The price can move before it completes, so you may get slightly less.", `${m.ticker} can lose value after you buy it.`]
          }
        />
      </FlowPage>
    );

  return (
    <div className="flex min-h-full flex-col">
      <BackHeader title={`Buy ${m.ticker}`} subtitle={`on ${network}`} center />

      <main className="flex flex-1 flex-col gap-6 px-4 pb-6">
        <ConditionBanner />
        <div className="flex flex-col items-center pt-4">
          <label htmlFor="buy-amount" className="sr-only">
            Amount in dollars
          </label>
          <div className="flex items-baseline justify-center font-display text-6xl font-semibold tracking-tight">
            <span aria-hidden className={amount ? "text-fg" : "text-muted"}>
              $
            </span>
            <input
              id="buy-amount"
              inputMode="decimal"
              autoComplete="off"
              value={raw}
              onChange={(e) => setRaw(e.target.value.replace(/[^0-9.]/g, "").slice(0, 7))}
              aria-invalid={!!problem}
              aria-describedby="buy-amount-help"
              placeholder="0"
              style={{ width: `${Math.max(1, raw.length) * 0.62}em` }}
              className="bg-transparent text-left text-fg placeholder:text-muted focus:outline-none"
            />
          </div>
          <p id="buy-amount-help" className="mt-2 text-sm text-muted">
            You get about {formatTokenQty(q.qty, m)}
          </p>
          <div className="mt-4 flex gap-2">
            {QUICK.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setRaw(String(v))}
                aria-pressed={amount === v}
                className={`min-h-[44px] rounded-pill border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${
                  amount === v ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"
                }`}
              >
                ${v}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPicking(true)}
          className="flex min-h-[64px] items-center gap-3 rounded-card border border-border bg-surface px-4 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
        >
          <span className="flex-1">
            <span className="block text-sm text-muted">Pay with</span>
            <span className="block font-medium">
              {pm.label} <span className="font-normal text-muted">· {pm.hint}</span>
            </span>
          </span>
          <span className="text-sm font-medium text-accent">Change</span>
          <ChevronDownIcon size={16} className="text-muted" />
        </button>

        {m.rwa && (
          <section aria-label="Before you buy" className="overflow-hidden rounded-card border border-border bg-surface">
            <div className="space-y-2 px-4 pt-3 text-sm">
              <p>
                <span className="font-medium">Follows:</span> <span className="text-secondary">{m.rwa.follows}.</span>
              </p>
              <p>
                <span className="font-medium">Might not be allowed:</span> <span className="text-secondary">{m.rwa.notFor}</span>
              </p>
            </div>
            <SwitchRow label="I'm allowed to buy this" hint="Where I live, and none of the above applies" on={allowed} onChange={setAllowed} />
          </section>
        )}

        {m.networks.length > 1 && !money && (
          <fieldset>
            <legend className="text-sm font-medium text-secondary">Arrives on</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {m.networks.map((n) => (
                <label
                  key={n}
                  className={`flex min-h-[44px] cursor-pointer items-center rounded-pill border px-4 text-sm font-medium ${
                    network === n ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"
                  }`}
                >
                  <input type="radio" name="buy-network" value={n} checked={network === n} onChange={() => setNetwork(n)} className="sr-only" />
                  {n}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        <dl className="divide-y divide-border rounded-card border border-border px-4 text-sm">
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">You pay</dt>
            <dd className="font-medium">{formatUsd(amount)}</dd>
          </div>
          <div className="py-3">
            <div className="flex justify-between gap-4">
              <dt className="text-muted">Fee</dt>
              <dd className="font-medium">{q.feeUsd > 0 ? formatUsd(q.feeUsd) : "No fee"}</dd>
            </div>
            <p className="mt-1 text-xs text-muted">{money ? "Digital dollars are made one for one." : "Set by the payment partner. Bank is usually the cheapest."}</p>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">You get about</dt>
            <dd className="font-display font-semibold">{formatTokenQty(q.qty, m)}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-muted">Arrives</dt>
            <dd className="text-right font-medium">
              {ARRIVES[method]} {money ? "in Money" : `on ${network}`}
            </dd>
          </div>
        </dl>

        <p className="text-xs text-muted">
          {m.symbol === "musd" ? "mUSD is a digital dollar. It is not a bank account and is not insured. " : ""}
          Card, bank and Apple Pay purchases are handled by a payment partner. Prices move, so the amount you get can
          change slightly.
        </p>
      </main>

      <div className="sticky bottom-0 z-10 border-t border-border bg-bg px-4 pt-3 pb-[max(env(safe-area-inset-bottom),12px)]">
        <MainButton onClick={() => { setReviewing(true); scrollPhoneToTop(); }} networks={[network]} problem={problem}>
          Review
        </MainButton>
      </div>

      <BottomSheet open={picking} onClose={() => setPicking(false)} title="Pay with" inPhoneFrame>
        <ul className="-mx-2 pb-2">
          {PAY_METHODS.map((p) => {
            const on = p.id === method;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    setMethod(p.id);
                    setPicking(false);
                  }}
                  aria-pressed={on}
                  className={`flex min-h-[64px] w-full items-center gap-3 rounded-card px-3 text-left focus-visible:outline-2 focus-visible:outline-accent ${
                    on ? "bg-raised" : "hover:bg-raised"
                  }`}
                >
                  <span className="flex-1">
                    <span className="block font-medium">{p.label}</span>
                    <span className="block text-sm text-muted">{p.hint}</span>
                  </span>
                  <span className="text-right text-sm">
                    <span className="block font-medium">{formatTokenQty(buyQuote(m, amount, p.id).qty, m)}</span>
                    <span className="block text-muted">{ARRIVES[p.id].toLowerCase().replace("in ", "")}</span>
                  </span>
                  <span className="flex w-5 justify-center text-accent">{on && <CheckIcon size={18} strokeWidth={2.25} />}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="pb-2 text-sm text-muted">The amount already has each method&apos;s fee taken off.</p>
      </BottomSheet>
    </div>
  );
}
