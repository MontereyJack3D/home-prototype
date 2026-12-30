"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LIVE, liveWhat, predictionById, sideCents, type LiveTrade } from "@/data/explore";
import type { Portfolio } from "@/lib/balanceService";
import { predictionDraft } from "@/lib/firstMove";
import { formatUsd, shortUsd } from "@/lib/format";
import { BUY_ROUTE_COST, formatTokenQty, marketBySymbol } from "@/lib/market";
import { planPay } from "@/lib/pay";
import { useAppStore, usePersona } from "@/lib/store";
import { EmptyState, FlowGate, FlowPage, Fresh, MainButton, ReviewDetails, secondaryCls, useConfirm } from "@/components/flow/kit";
import { PayWith } from "@/components/flow/PayWith";
import { ConditionBanner } from "@/components/ConditionNotice";
import { Amounts, card } from "@/components/explore/parts";
import { Face, traderById } from "./parts";

/** A trade someone I copy just made, ready to review at my own size. Nothing happens without the button. */
export function CopyReview() {
  const id = useSearchParams().get("trade");
  const trade = LIVE.find((l) => l.id === id);
  return (
    <Fresh key={id}>
      <FlowGate title="Copy a trade" what="your tokens">
        {(spend) => (trade ? <Review trade={trade} spend={spend} /> : <Missing title="This trade is gone" body="It may be too old to copy." />)}
      </FlowGate>
    </Fresh>
  );
}

const Missing = ({ title, body, action = { label: "See live trades", href: "/explore?room=follow" } }: { title: string; body: string; action?: { label: string; href: string } }) => (
  <FlowPage title="Copy a trade">
    <EmptyState title={title} body={body} action={action} />
  </FlowPage>
);

function Review({ trade, spend }: { trade: LiveTrade; spend: Portfolio }) {
  const router = useRouter();
  const confirm = useConfirm();
  const patch = useAppStore((s) => s.patch);
  const size = usePersona((p) => p.copying[trade.traderId]?.usd ?? 10);
  const decided = usePersona((p) => (trade.marketId ? p.resolved[trade.marketId] : undefined));
  const [usd, setUsd] = useState(size);
  const [payId, setPayId] = useState<string | null>(null);
  const [feeId, setFeeId] = useState<string | null>(null);
  const t = traderById(trade.traderId)!;
  const m = marketBySymbol(trade.symbol)!;

  if (trade.verb === "Sold") {
    const held = spend.tokens.some((x) => x.symbol === trade.symbol);
    return <Missing title={`${t.name} sold some ${m.ticker}`} body={held ? `You hold ${m.ticker} too. You decide if you want to sell any.` : `You don't hold ${m.ticker}, so there is nothing to copy.`} action={held ? { label: `Sell ${m.ticker}`, href: `/sell?token=${m.symbol}` } : undefined} />;
  }
  if (decided) return <Missing title="This market is decided" body={`The answer was ${decided}, so there is nothing left to buy.`} />;

  const market = trade.marketId ? predictionById(trade.marketId)! : null;
  // Tokens arrive on the first network they live on.
  const network = market ? "Network A" : m.networks[0];
  const pay = planPay(spend.tokens, usd, payId, network, feeId, market ? undefined : m.symbol);
  const paidWithStable = !!marketBySymbol(pay.id)?.stable;
  const swapFee = !market && paidWithStable ? Math.max(0.01, Math.round(usd * BUY_ROUTE_COST * 100) / 100) : 0;
  const worth = usd - swapFee;
  const qty = worth / m.priceUsd;
  const cents = market ? sideCents(market, trade.side!) : 0;
  const gets = market ? `${(usd / (cents / 100)).toFixed(2)} ${trade.side} shares` : formatTokenQty(qty, m);
  const feeUsd = pay.feeUsd + swapFee;
  const note = `You copied ${t.name}${market ? "" : ", who gets a share of the fee"}. ${pay.why}`;

  const handled = () => patch((p) => ({ handledCopies: [...p.handledCopies, trade.id] }));
  const go = () => {
    handled();
    if (market) {
      const d = predictionDraft(market.id, trade.side!, usd, pay);
      return confirm({ ...d, tx: { ...d.tx, who: t.name, why: note } });
    }
    confirm({
      label: `Copying ${t.name}: ${shortUsd(usd)} of ${m.ticker}`,
      effects: [...pay.effects, { t: "token", symbol: m.symbol, network, qty }],
      tx: { kind: "swap", title: `Copied ${t.name}: ${m.ticker}`, detail: `${gets} on ${network}`, amountUsd: usd, direction: "move", symbol: m.symbol, gave: { label: pay.leaves, usd }, got: { label: gets, usd: worth, network }, feeUsd, networks: pay.networks, why: note, next: { label: `See ${m.ticker}`, href: `/token/${m.symbol}` } },
    });
  };

  return (
    <FlowPage
      title="Copy a trade"
      subtitle={`From ${t.name}`}
      footer={
        <div className="space-y-2">
          <MainButton networks={pay.networks} onClick={go}>
            Buy {shortUsd(usd)} of {market ? trade.side : m.ticker}
          </MainButton>
          <button
            type="button"
            className={secondaryCls}
            onClick={() => {
              handled();
              router.push(`/trader?id=${t.id}`);
            }}
          >
            Skip this one
          </button>
        </div>
      }
    >
      <ConditionBanner />
      <section className={`flex gap-3 p-4 ${card}`}>
        <Face trader={t} />
        <div className="min-w-0 text-sm">
          <p>
            <span className="font-medium">{t.name}</span> bought {shortUsd(trade.amountUsd)} of <span className="font-medium">{liveWhat(trade)}</span>
          </p>
          <p className="text-xs text-muted">{trade.ago} ago</p>
          {trade.note && <p className="mt-1 text-secondary">&ldquo;{trade.note}&rdquo;</p>}
        </div>
      </section>
      <div>
        <p className="mb-2 text-sm font-medium">Your size</p>
        <Amounts values={[10, 25, 50]} value={usd} onChange={setUsd} />
      </div>
      <PayWith plan={pay} onChange={setPayId} />
      <ReviewDetails
        leaves={{ value: pay.leaves, note: `Worth ${formatUsd(usd)}` }}
        arrives={{ value: gets, note: market ? `At ${cents}¢ each. Each pays $1 if it's ${trade.side}.` : `Worth about ${formatUsd(worth)}, on ${network}` }}
        feeUsd={feeUsd}
        feeNote={market ? "Copying costs nothing extra." : `${t.name} gets a share of this.`}
        fee={pay.fee}
        onFee={setFeeId}
        takes="A few seconds"
        risks={[market ? `If you're wrong, you lose all ${formatUsd(usd)}.` : `${m.ticker} can lose value after you buy it.`, `The price may have moved since ${t.name} bought.`, `${t.name} may sell without you. You'll be asked about that too.`]}
      />
    </FlowPage>
  );
}
