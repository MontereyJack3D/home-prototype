"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Token } from "@/data/mock";
import type { Portfolio } from "@/lib/balanceService";
import { amountText, leave, mostMovable, planFee, qtyOf, spendEffects, takeFrom } from "@/lib/fees";
import { formatUsd } from "@/lib/format";
import type { Effect } from "@/lib/ledger";
import { formatTokenQty, marketBySymbol } from "@/lib/market";
import { LENT, networkById, STAKED, UNSTAKING } from "@/lib/networks";
import { useAppStore } from "@/lib/store";
import { ConditionBanner } from "@/components/ConditionNotice";
import { AmountBox, EmptyState, FlowGate, FlowPage, Fresh, heldItem, MainButton, NothingYet, QuickShares, ReviewDetails, TokenSheet, useConfirm, useMoney, type Problem } from "@/components/flow/kit";
import { ReviewRow } from "@/components/onboarding/parts";

type Kind = "lend" | "stake";

const COPY = {
  lend: {
    title: "Lend", verb: "Lend", doing: "Lending", did: "Lent", place: LENT, back: "Take back", siteId: "harbor", who: "Harbor Lend",
    rate: { usdc: "3.9%", usdt: "3.8%", dai: "3.6%", op: "1.8%", arb: "1.6%", link: "0.9%", uni: "0.8%", pol: "2.1%", eth: "1.9%" } as Record<string, string>,
    backTakes: "About 1 minute",
    risks: ["If Harbor Lend or its borrowers fail, you could lose some or all of it.", "The rate changes daily and can fall to almost nothing.", "Harbor Lend will see your address."],
  },
  stake: {
    title: "Stake", verb: "Stake", doing: "Staking", did: "Staked", place: STAKED, back: "Unstake", siteId: undefined, who: undefined,
    rate: { eth: "3.0%" } as Record<string, string>,
    backTakes: "About 2 days",
    risks: ["Getting it back can take a few days, and the price can move while you wait.", "If the people running the network's computers break its rules, a small part can be lost.", "The rate can change."],
  },
};

/** Put a token to work, or take it back with ?out=1. What it could earn is never promised. */
export function EarnFlow({ kind }: { kind: Kind }) {
  const params = useSearchParams();
  const symbol = params.get("token") ?? (kind === "stake" ? "eth" : null);
  const out = params.get("out") === "1";
  const c = COPY[kind];
  return (
    <Fresh key={`${kind}-${symbol}-${out}`}>
      <FlowGate title={out ? c.back : c.title} what="your tokens">
        {(spend, data) => (out && symbol ? <TakeBack kind={kind} symbol={symbol} spend={spend} data={data} /> : <PutIn kind={kind} start={symbol} spend={spend} />)}
      </FlowGate>
    </Fresh>
  );
}

function PutIn({ kind, start, spend }: { kind: Kind; start: string | null; spend: Portfolio }) {
  const c = COPY[kind];
  const able = spend.tokens.filter((t) => c.rate[t.symbol]);
  const [symbol, setSymbol] = useState(able.some((t) => t.symbol === start) ? start! : (able[0]?.symbol ?? ""));
  const [raw, setRaw] = useState("");
  const [feeId, setFeeId] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const patch = useAppStore((s) => s.patch);
  const confirm = useConfirm();
  const money = useMoney();
  const t = able.find((x) => x.symbol === symbol);
  const wanted = start ? marketBySymbol(start) : undefined;

  if (!t || (start && !able.some((x) => x.symbol === start) && kind === "stake"))
    return (
      <FlowPage title={c.title}>
        {kind === "stake" ? (
          <EmptyState title="You need some ETH first" body="Staking puts your ETH to work helping to run its network." action={{ label: "Buy ETH", href: "/buy?token=eth" }} />
        ) : (
          <NothingYet spend={spend} title="Nothing to lend yet" body="Add digital dollars or a token, and you can lend it here." />
        )}
      </FlowPage>
    );

  const m = marketBySymbol(t.symbol)!;
  const qty = parseFloat(raw) || 0;
  const network = takeFrom(t, qty || qtyOf(t))[0].network;
  const feeUsd = networkById(network).feeUsd;
  const most = mostMovable(spend.tokens, t, network, feeUsd, feeId);
  const fee = planFee(spend.tokens, network, feeUsd, { symbol: t.symbol, qty }, feeId);
  const parts = takeFrom(t, qty).map((p) => p.network);
  const usd = qty * m.priceUsd;
  const rate = c.rate[t.symbol];
  const problem: Problem | null =
    most <= 0
      ? { text: `Your ${t.ticker} is worth less than the ${formatUsd(feeUsd)} fee.` }
      : qty <= 0
        ? { text: "Type an amount.", fix: { label: "Use half", run: () => setRaw(amountText(qtyOf(t) / 2, m.priceUsd)) } }
        : qty > most + 1e-9
          ? { text: `The most you can ${c.verb.toLowerCase()} is ${formatTokenQty(most, m)}.`, fix: { label: "Use the most", run: () => setRaw(amountText(most, m.priceUsd)) } }
          : null;

  if (reviewing && !problem)
    return (
      <FlowPage
        title="Review"
        subtitle={`${c.verb} ${t.ticker}`}
        onBack={() => setReviewing(false)}
        footer={
          <MainButton
            networks={parts}
            onClick={() => {
              // Lending needs the site to see this address, as the review says.
              if (c.siteId)
                patch((p) => ({ sites: p.sites.some((x) => x.siteId === c.siteId) ? p.sites.map((x) => (x.siteId === c.siteId ? { ...x, lastUsed: "Just now" } : x)) : [{ id: `a-${c.siteId}`, siteId: c.siteId!, lastUsed: "Just now", access: "Can see your address", accountId: p.accountId }, ...p.sites] }));
              confirm({
                label: `${c.doing} ${formatTokenQty(qty, m)}`,
                effects: [...spendEffects(spend.tokens, t.symbol, qty, fee, network), { t: "token", symbol: t.symbol, network: c.place, qty }],
                tx: { kind: "stake", title: `${c.did} ${t.ticker}`, detail: `About ${rate} a year today`, amountUsd: usd, direction: "move", symbol: t.symbol, siteId: c.siteId, who: c.who, gave: { label: formatTokenQty(qty, m), usd, network }, got: { label: `${formatTokenQty(qty, m)}, ${c.did.toLowerCase()}`, usd }, feeUsd, networks: parts, why: `${fee.why} It still counts in your balance.`, next: { label: `See ${t.ticker}`, href: `/token/${t.symbol}` } },
              });
            }}
          >
            {c.verb} {formatTokenQty(qty, m)}
          </MainButton>
        }
      >
        <ConditionBanner />
        <ReviewDetails
          leaves={{ value: formatTokenQty(qty, m), note: `Worth ${formatUsd(usd)}` }}
          arrivesLabel="You earn about"
          arrives={{ value: `${rate} a year`, note: `Paid in ${t.ticker}. It can change at any time.` }}
          feeUsd={feeUsd}
          fee={fee}
          onFee={setFeeId}
          takes="About 1 minute"
          risks={c.risks}
        >
          <ReviewRow label="Getting it back" value={c.backTakes} note={`Open ${t.ticker} and choose ${c.back}.`} />
        </ReviewDetails>
      </FlowPage>
    );

  return (
    <FlowPage title={c.title} subtitle={c.who ? `On ${c.who}` : undefined} footer={<MainButton networks={parts} problem={problem} onClick={() => setReviewing(true)}>Review</MainButton>}>
      <ConditionBanner />
      {wanted && kind === "lend" && wanted.symbol !== t.symbol && !able.some((x) => x.symbol === wanted.symbol) && <p className="text-sm text-secondary">You don&apos;t hold {wanted.ticker}, so this starts from your {t.ticker}.</p>}
      <AmountBox label={`You ${c.verb.toLowerCase()}`} value={raw} onChange={setRaw} token={t} onToken={able.length > 1 ? () => setPicking(true) : undefined} invalid={qty > most} below={`${qty ? `${formatUsd(usd)} · ` : ""}You have ${money(t.valueUsd)}`} />
      <QuickShares onPick={(s) => setRaw(amountText(s === 1 ? most : Math.min(most, qtyOf(t) * s), m.priceUsd))} />
      <dl className="divide-y divide-border rounded-card border border-border bg-surface px-4 text-sm">
        <ReviewRow label="Rate today" value={`About ${rate} a year`} note="This can change." />
        <ReviewRow label="Getting it back" value={c.backTakes} />
      </dl>
      <TokenSheet
        open={picking}
        onClose={() => setPicking(false)}
        title={`What to ${c.verb.toLowerCase()}`}
        owned={able.map((x) => ({ ...heldItem(x), hint: `About ${c.rate[x.symbol]} a year today` }))}
        onPick={(s) => {
          setSymbol(s);
          setRaw("");
          setPicking(false);
        }}
      />
    </FlowPage>
  );
}

function TakeBack({ kind, symbol, spend, data }: { kind: Kind; symbol: string; spend: Portfolio; data: Portfolio }) {
  const c = COPY[kind];
  const confirm = useConfirm();
  const [share, setShare] = useState(1);
  const [feeId, setFeeId] = useState<string | null>(null);
  const m = marketBySymbol(symbol);
  const t: Token | undefined = data.tokens.find((x) => x.symbol === symbol);
  const inside = qtyOf(t, c.place);
  if (!m || !t || inside <= 0)
    return (
      <FlowPage title={c.back}>
        <EmptyState title="Nothing to take back" body={`You have no ${m?.ticker ?? "tokens"} ${c.did.toLowerCase()} right now.`} action={{ label: "Go to Home", href: "/home" }} />
      </FlowPage>
    );
  const network = m.networks[0];
  const feeUsd = networkById(network).feeUsd;
  const qty = inside * share;
  const fee = planFee(spend.tokens, network, feeUsd, null, feeId);
  // With nothing else in the wallet, the fee comes off what is coming back.
  const payer = spend.tokens.find((x) => x.symbol === fee.pay?.symbol);
  const get = payer ? qty : Math.max(0, qty - feeUsd / m.priceUsd);
  const lands = kind === "stake" ? UNSTAKING : network;
  const effects: Effect[] = [
    { t: "token", symbol, network: c.place, qty: -qty },
    { t: "token", symbol, network: lands, qty: get },
    ...(payer && fee.pay ? leave(payer.symbol, takeFrom(payer, fee.pay.qty, network)) : []),
  ];
  const note = kind === "stake" ? "It shows as on its way back until then." : `In your wallet, on ${network}`;
  return (
    <FlowPage
      title={c.back}
      subtitle={m.ticker}
      footer={
        <MainButton
          networks={[network]}
          problem={get <= 0 ? { text: `This is worth less than the ${formatUsd(feeUsd)} fee.` } : null}
          onClick={() =>
            confirm({
              label: `${kind === "stake" ? "Unstaking" : "Taking back"} ${formatTokenQty(qty, m)}`,
              effects,
              tx: { kind: "stake", title: `${kind === "stake" ? "Unstaked" : "Took back"} ${m.ticker}`, detail: c.who ? `From ${c.who}` : "Ready in about 2 days", amountUsd: get * m.priceUsd, direction: "move", symbol, siteId: c.siteId, who: c.who, gave: { label: `${formatTokenQty(qty, m)}, ${c.did.toLowerCase()}` }, got: { label: formatTokenQty(get, m), usd: get * m.priceUsd }, feeUsd, networks: [network], arrives: kind === "stake" ? "In about 2 days" : undefined, why: payer ? fee.why : `You had nothing else to pay the fee with, so it came off the ${m.ticker}.`, next: { label: `See ${m.ticker}`, href: `/token/${symbol}` } },
            })
          }
        >
          {c.back} {formatTokenQty(qty, m)}
        </MainButton>
      }
    >
      <ConditionBanner />
      <div role="radiogroup" aria-label="How much" className="grid grid-cols-3 gap-2">
        {[0.25, 0.5, 1].map((s) => (
          <button key={s} type="button" role="radio" aria-checked={s === share} onClick={() => setShare(s)} className={`min-h-[44px] rounded-pill border text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${s === share ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"}`}>
            {s === 1 ? "All" : `${s * 100}%`}
          </button>
        ))}
      </div>
      <ReviewDetails
        leavesLabel={`Stops earning`}
        leaves={{ value: formatTokenQty(qty, m), note: `Worth ${formatUsd(qty * m.priceUsd)}` }}
        arrivesLabel="You get"
        arrives={{ value: formatTokenQty(get, m), note }}
        feeUsd={feeUsd}
        fee={payer ? fee : undefined}
        onFee={setFeeId}
        takes={c.backTakes}
        risks={[kind === "stake" ? "The price can move while you wait, and you can't use it until it's back." : "If many people take theirs back at once, it can take longer."]}
      />
    </FlowPage>
  );
}
