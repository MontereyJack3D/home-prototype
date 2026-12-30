"use client";

import { useState } from "react";
import type { Portfolio } from "@/lib/balanceService";
import { leave, takeFrom, qtyOf } from "@/lib/fees";
import { formatUsd } from "@/lib/format";
import { BUY_ROUTE_COST, formatTokenQty, marketBySymbol } from "@/lib/market";
import { isLocked, networkById } from "@/lib/networks";
import { useAppStore } from "@/lib/store";
import { SMALL_BALANCE_USD } from "@/components/home/TokenList";
import { ConditionBanner } from "@/components/ConditionNotice";
import { CheckIcon } from "@/components/icons";
import { TokenAvatar } from "@/components/TokenRow";
import { EmptyState, FlowGate, FlowPage, Fresh, MainButton, RadioPills, ReviewDetails, useConfirm, useMoney, Warning, type Problem } from "@/components/flow/kit";
import { scrollPhoneToTop } from "@/components/onboarding/parts";

/** Warn once fees take at least this share of the total. */
const BIG_SHARE = 0.05;

export function BatchSellFlow() {
  return (
    <Fresh>
      <FlowGate title="Batch sell" what="your tokens">
        {(spend, data) => <Batch spend={spend} unverified={data.tokens.filter((t) => t.unverified).length} />}
      </FlowGate>
    </Fresh>
  );
}

function Batch({ spend, unverified }: { spend: Portfolio; unverified: number }) {
  const confirm = useConfirm();
  const recordUse = useAppStore((s) => s.recordUse);
  const money = useMoney();
  // Already without unverified tokens. Swapping one means approving it, which is how the scam works.
  const small = spend.tokens.filter((t) => t.valueUsd < SMALL_BALANCE_USD && !t.networks!.some((n) => isLocked(n.network)));
  const [skip, setSkip] = useState<string[]>([]);
  const [into, setInto] = useState<"usdc" | "eth">("usdc");
  const [reviewing, setReviewing] = useState(false);
  const chosen = small.filter((t) => !skip.includes(t.symbol) && t.symbol !== into);
  const total = chosen.reduce((a, t) => a + t.valueUsd, 0);
  const nets = Array.from(new Set(chosen.flatMap((t) => t.networks!.map((n) => n.network))));
  const netFee = chosen.reduce((a, t) => a + networkById(t.networks![0].network).feeUsd / 2, 0);
  const feeUsd = Math.ceil((netFee + total * BUY_ROUTE_COST) * 100) / 100;
  const share = total > 0 ? feeUsd / total : 0;
  const getUsd = Math.max(0, total - feeUsd);
  const m = marketBySymbol(into)!;
  const got = formatTokenQty(getUsd / m.priceUsd, m);

  if (small.length === 0)
    return (
      <FlowPage title="Batch sell">
        <ConditionBanner />
        <EmptyState title="No small balances" body={`Nothing here is worth less than $1.${unverified ? " Unverified tokens are left out on purpose: they are often scams." : ""}`} action={{ label: "Swap a token", href: "/swap" }} />
      </FlowPage>
    );

  const warn = share >= BIG_SHARE && chosen.length > 0 && (
    <Warning>
      <strong>Fees take {Math.round(share * 100)}% of this.</strong> These amounts are small, so {formatUsd(feeUsd)} is a big share. Keeping them costs nothing.
    </Warning>
  );
  const problem: Problem | null =
    chosen.length === 0 ? { text: "Pick at least one token.", fix: { label: "Pick all of them", run: () => setSkip([]) } } : getUsd < 0.01 ? { text: "The fee would take all of it.", fix: { label: "Pick all of them", run: () => setSkip([]) } } : null;

  if (reviewing) {
    const sell = () => {
      recordUse("batchSell");
      confirm({
        label: `Combining ${chosen.length} small ${chosen.length === 1 ? "balance" : "balances"}`,
        effects: [...chosen.flatMap((t) => leave(t.symbol, takeFrom(t, qtyOf(t)))), { t: "token", symbol: into, network: "Network A", qty: getUsd / m.priceUsd }],
        tx: {
          kind: "swap",
          title: `Combined ${chosen.length} small ${chosen.length === 1 ? "balance" : "balances"}`,
          detail: `${chosen.map((t) => t.ticker).join(", ")} into ${m.ticker}`,
          amountUsd: Math.round(getUsd * 100) / 100,
          direction: "move",
          symbol: into,
          gave: { label: chosen.map((t) => formatTokenQty(qtyOf(t), marketBySymbol(t.symbol)!)).join(", "), usd: total },
          got: { label: got, usd: getUsd, network: "Network A" },
          feeUsd,
          networks: Array.from(new Set([...nets, "Network A"])),
          why: "We took the fees out of what you got, so you didn't need any ETH.",
          retry: "/batch-sell",
          next: { label: `See ${m.ticker}`, href: `/token/${into}` },
        },
      });
    };
    return (
      <FlowPage title="Review" onBack={() => setReviewing(false)} footer={<MainButton networks={nets} onClick={sell}>Combine into {m.ticker}</MainButton>}>
        <ConditionBanner />
        {warn}
        <ReviewDetails
          leaves={{ value: formatUsd(total), note: chosen.map((t) => formatTokenQty(qtyOf(t), marketBySymbol(t.symbol)!)).join(", ") }}
          arrives={{ value: got, note: `About ${formatUsd(getUsd)}, on Network A` }}
          feeUsd={feeUsd}
          feeNote="Taken out of what you get, so you don't need any ETH."
          takes="About a minute"
          risks={["Prices can move before it completes, so you may get slightly less.", "Each token is sold on its own. If one fails, you keep it."]}
        />
      </FlowPage>
    );
  }

  return (
    <FlowPage
      title="Batch sell"
      subtitle="Turn small balances into one token"
      footer={
        <>
          <dl aria-live="polite" className="mb-3 flex justify-between text-sm">
            <div>
              <dt className="inline text-muted">Total </dt>
              <dd className="inline font-medium">{money(total)}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Fees </dt>
              <dd className="inline font-medium">{formatUsd(chosen.length ? feeUsd : 0)}</dd>
            </div>
          </dl>
          <MainButton networks={nets} problem={problem} onClick={() => { setReviewing(true); scrollPhoneToTop(); }}>
            Review
          </MainButton>
        </>
      }
    >
      <ConditionBanner />
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-secondary">Under $1 each</legend>
        <ul className="divide-y divide-border rounded-card border border-border bg-surface">
          {small.map((t) => {
            const on = chosen.includes(t);
            return (
              <li key={t.symbol}>
                <label className="flex min-h-[60px] cursor-pointer items-center gap-3 px-3 py-2 focus-within:outline-2 focus-within:outline-accent">
                  <input type="checkbox" className="sr-only" checked={on} disabled={t.symbol === into} onChange={() => setSkip((s) => (s.includes(t.symbol) ? s.filter((x) => x !== t.symbol) : [...s, t.symbol]))} />
                  <span aria-hidden className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${on ? "border-accent bg-accent text-bg" : "border-border"}`}>
                    {on && <CheckIcon size={14} strokeWidth={3} />}
                  </span>
                  <TokenAvatar symbol={t.symbol} ticker={t.ticker} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{t.name}</span>
                    <span className="block text-sm text-muted">{t.networks!.map((n) => n.network).join(", ")}</span>
                  </span>
                  <span className="font-display">{money(t.valueUsd)}</span>
                </label>
              </li>
            );
          })}
        </ul>
      </fieldset>
      {unverified > 0 && (
        <p className="text-sm text-muted">
          {unverified} unverified {unverified === 1 ? "token is" : "tokens are"} left out. Selling one means approving it, and that is how these scams work.
        </p>
      )}
      <RadioPills legend="Turn them into" options={[{ id: "usdc", label: "USDC" }, { id: "eth", label: "ETH" }]} value={into} onChange={setInto} />
      {warn}
    </FlowPage>
  );
}
