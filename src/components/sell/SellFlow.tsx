"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Portfolio } from "@/lib/balanceService";
import { CASH_METHODS, cashArrival, type CashMethod } from "@/lib/cashOut";
import { amountText, mostMovable, planFee, qtyOf, spendEffects } from "@/lib/fees";
import { formatUsd } from "@/lib/format";
import { formatAmount, formatTokenQty, marketBySymbol } from "@/lib/market";
import { networkById } from "@/lib/networks";
import { useAppStore } from "@/lib/store";
import { ConditionBanner } from "@/components/ConditionNotice";
import { AmountBox, FlowGate, FlowPage, Fresh, heldItem, MainButton, NothingYet, QuickShares, ReviewDetails, TokenSheet, useConfirm, useMoney, Warning, type Problem } from "@/components/flow/kit";
import { CashMethodPicker } from "@/components/flow/CashMethodPicker";
import { scrollPhoneToTop } from "@/components/onboarding/parts";

/** Sell for cash: token, amount, bank or card, review. */
export function SellFlow() {
  const params = useSearchParams();
  return (
    <Fresh key={params.toString()}>
      <FlowGate title="Sell" what="your tokens">
        {(spend) => <Sell spend={spend} asked={params.get("token")} />}
      </FlowGate>
    </Fresh>
  );
}

function Sell({ spend, asked }: { spend: Portfolio; asked: string | null }) {
  const router = useRouter();
  const confirm = useConfirm();
  const recordUse = useAppStore((s) => s.recordUse);
  const money = useMoney();
  const tokens = spend.tokens;
  const [symbol, setSymbol] = useState(tokens.some((t) => t.symbol === asked) ? asked! : (tokens[0]?.symbol ?? ""));
  const [text, setText] = useState("");
  const [maxed, setMaxed] = useState(false);
  const [method, setMethod] = useState<CashMethod>("bank");
  const [feeToken, setFeeToken] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [now] = useState(() => Date.now());

  const token = tokens.find((t) => t.symbol === symbol);
  const m = marketBySymbol(symbol);
  if (!token || !m)
    return (
      <FlowPage title="Sell">
        <ConditionBanner />
        <NothingYet spend={spend} title="Nothing to sell yet" body="When you hold a token, you can sell it here and get cash in your bank or on your card." />
      </FlowPage>
    );

  const network = [...token.networks!].sort((a, b) => (b.qty ?? 0) - (a.qty ?? 0))[0].network;
  const netFee = networkById(network).feeUsd;
  const all = qtyOf(token);
  const most = mostMovable(tokens, token, network, netFee, feeToken);
  const qty = maxed ? most : parseFloat(text) || 0;
  const usd = qty * m.priceUsd;
  const cash = CASH_METHODS.find((c) => c.id === method)!;
  const serviceFee = Math.round(usd * cash.rate * 100) / 100;
  const arrives = Math.max(0, Math.round((usd - serviceFee) * 100) / 100);
  const fee = planFee(tokens, network, netFee, { symbol, qty }, feeToken);

  const pickShare = (share: number) => {
    setMaxed(share === 1);
    setText(amountText(share === 1 ? most : all * share, m.priceUsd));
  };
  const theMost = { label: `Use the most you can: ${formatAmount(most, m.priceUsd)}`, run: () => pickShare(1) };
  const problem: Problem | null =
    most <= 0
      ? { text: "The network fee is more than this is worth.", fix: { label: "Combine small balances instead", run: () => router.push("/batch-sell") } }
      : qty <= 0
        ? { text: "Enter how much to sell.", fix: { label: "Use half", run: () => pickShare(0.5) } }
        : qty > all + 1e-9
          ? { text: `You have ${formatTokenQty(all, m)}.`, fix: theMost }
          : !fee.pay || (fee.pay.symbol === symbol && qty + fee.pay.qty > all + 1e-9)
            ? { text: "That leaves nothing to pay the network fee.", fix: theMost }
            : arrives < 0.01
              ? { text: "That's too little to sell.", fix: theMost }
              : null;

  const total = serviceFee + netFee;
  if (reviewing) {
    const sell = () => {
      recordUse("sell");
      const label = formatTokenQty(qty, m);
      confirm({
        label: `Selling ${label}`,
        effects: spendEffects(tokens, symbol, qty, fee, network),
        tx: {
          kind: "sell",
          title: `Sold ${m.ticker} for cash`,
          detail: `To your ${cash.short} · ${network}`,
          amountUsd: Math.round(usd * 100) / 100,
          direction: "out",
          symbol,
          gave: { label, usd, network },
          got: { label: `${formatUsd(arrives)} to your ${cash.short}` },
          feeUsd: total,
          networks: [network],
          arrives: cashArrival(method, now),
          why: `The sale is done. ${method === "bank" ? "Banks take a day or two to show it." : "Cards usually show it within the hour."} ${fee.why}`,
          retry: `/sell?token=${symbol}`,
          next: { label: `See ${m.ticker}`, href: `/token/${symbol}` },
        },
      });
    };
    return (
      <FlowPage title="Review sale" onBack={() => setReviewing(false)} footer={<MainButton networks={[network]} onClick={sell}>Sell for {formatUsd(arrives)}</MainButton>}>
        <ConditionBanner />
        {total > usd * 0.1 && <Warning>Fees take {Math.round((total / usd) * 100)}% of this. Selling a larger amount at once costs less.</Warning>}
        <ReviewDetails
          leavesLabel="You sell"
          leaves={{ value: formatTokenQty(qty, m), note: `About ${formatUsd(usd)}, from ${network}` }}
          arrivesLabel="You get about"
          arrives={{ value: formatUsd(arrives), note: `In your ${cash.short}` }}
          feeUsd={total}
          feeNote={`${formatUsd(serviceFee)} to pay out, already taken off, and ${formatUsd(netFee)} for the network.`}
          fee={fee}
          onFee={setFeeToken}
          takes={cash.takes}
          risks={["The price can move before it completes, so the cash can be slightly different.", `If your ${cash.short} turns it down, it comes back to this wallet as digital dollars.`, "Selling can count for tax where you live."]}
        />
      </FlowPage>
    );
  }

  return (
    <FlowPage
      title="Sell"
      footer={
        <MainButton networks={[network]} problem={problem} onClick={() => { setReviewing(true); scrollPhoneToTop(); }}>
          Review
        </MainButton>
      }
    >
      <ConditionBanner />
      <AmountBox
        label="You sell"
        value={text}
        invalid={qty > all + 1e-9}
        onChange={(v) => {
          setText(v);
          setMaxed(false);
        }}
        token={m}
        onToken={() => setPicking(true)}
        below={`${qty > 0 ? `About ${formatUsd(usd)} · ` : ""}You have ${money(token.valueUsd)}`}
      />
      <QuickShares onPick={pickShare} />
      <CashMethodPicker value={method} onChange={setMethod} />
      <p className="text-sm text-muted">{qty > 0 && !problem ? `You get about ${formatUsd(arrives)}. ${cash.takes}.` : "You see the exact cash and fee before you sell."}</p>
      <TokenSheet
        open={picking}
        onClose={() => setPicking(false)}
        title="Sell which token?"
        owned={tokens.map(heldItem)}
        onPick={(s) => {
          setSymbol(s);
          setText("");
          setMaxed(false);
          setPicking(false);
        }}
      />
    </FlowPage>
  );
}
