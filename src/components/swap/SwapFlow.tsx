"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Portfolio } from "@/lib/balanceService";
import { amountText, mostMovable, planFee, qtyOf, spendEffects } from "@/lib/fees";
import { formatUsd } from "@/lib/format";
import type { Effect, TxDraft } from "@/lib/ledger";
import { ALL_MARKETS, formatAmount, formatTokenQty, marketBySymbol, type MarketInfo } from "@/lib/market";
import { networkById } from "@/lib/networks";
import { IMPACT_WARN, quoteSwap, type SwapRoute } from "@/lib/swapRoute";
import { useAppStore } from "@/lib/store";
import { ConditionBanner } from "@/components/ConditionNotice";
import { SwapIcon } from "@/components/icons";
import {
  AmountBox,
  EmptyState,
  FlowGate,
  FlowPage,
  Fresh,
  heldItem,
  MainButton,
  marketItem,
  NothingYet,
  QuickShares,
  RadioPills,
  ReviewDetails,
  TokenSheet,
  useConfirm,
  useMoney,
  Warning,
  type Problem,
} from "@/components/flow/kit";
import { scrollPhoneToTop } from "@/components/onboarding/parts";

const REFRESH_S = 12;

/** Swap, including between networks. Opens on the largest token this person can use. `intoMoney` is the same flow with digital dollars fixed as the result. */
export function SwapFlow({ intoMoney = false }: { intoMoney?: boolean }) {
  const params = useSearchParams();
  const bridge = params.get("mode") === "bridge";
  return (
    <Fresh key={params.toString()}>
      <FlowGate title={intoMoney ? "Add to Money" : bridge ? "Bridge" : "Swap"} what="your tokens">{(spend) => <Swap spend={spend} bridge={bridge} intoMoney={intoMoney} />}</FlowGate>
    </Fresh>
  );
}

const defaultTo = (from: string) => (from === "eth" ? "usdc" : "eth");

function Swap({ spend, bridge, intoMoney }: { spend: Portfolio; bridge: boolean; intoMoney: boolean }) {
  const router = useRouter();
  const params = useSearchParams();
  const confirm = useConfirm();
  const recordUse = useAppStore((s) => s.recordUse);
  const off = useAppStore((s) => s.settings.networksOff);
  const money = useMoney();
  const tokens = spend.tokens;

  const askedFrom = params.get(intoMoney ? "token" : "from");
  // Bridging needs a token that lives on more than one network.
  const usable = bridge ? tokens.filter((t) => marketBySymbol(t.symbol)!.networks.length > 1) : tokens;
  const askedTo = params.get("to") && marketBySymbol(params.get("to")!) ? params.get("to")! : null;
  // A link can ask for a token this person no longer holds. Start from one they do, without its amount.
  const holds = !askedFrom || usable.some((t) => t.symbol === askedFrom);
  const firstFrom = askedFrom && holds ? askedFrom : ((usable.find((t) => t.symbol !== askedTo) ?? usable[0])?.symbol ?? "");
  const [from, setFrom] = useState(firstFrom);
  const [to, setTo] = useState(intoMoney ? "musd" : bridge ? firstFrom : (askedTo ?? defaultTo(firstFrom)));
  const [text, setText] = useState(holds ? (params.get("amount") ?? "") : "");
  const [maxed, setMaxed] = useState(false);
  const [toNet, setToNet] = useState<string | null>(params.get("toNetwork"));
  const [fromNet, setFromNet] = useState<string | null>(params.get("fromNetwork"));
  const [feeToken, setFeeToken] = useState<string | null>(null);
  const [picking, setPicking] = useState<"from" | "to" | null>(null);
  const [review, setReview] = useState<{ route: SwapRoute; qty: number } | null>(null);
  const { drift, left } = useRate(!review);

  const token = tokens.find((t) => t.symbol === from);
  const fromM = marketBySymbol(from);
  const toM = marketBySymbol(to)!;
  const title = intoMoney ? "Add to Money" : bridge || (from && from === to) ? "Bridge" : "Swap";

  if (!fromM || tokens.length === 0)
    return (
      <FlowPage title={title}>
        <ConditionBanner />
        {tokens.length ? (
          <EmptyState title="Nothing to move between networks" body="The tokens you hold each live on one network only. You can swap them instead." action={{ label: "Swap instead", href: "/swap" }} />
        ) : (
          <NothingYet spend={spend} title="Nothing to swap yet" body="Add some tokens first. Then you can swap them for others here." />
        )}
      </FlowPage>
    );

  const same = from === to;
  const toMoney = to === "musd";
  const heldNets = token?.networks?.map((n) => n.network) ?? [];
  const source = same ? (fromNet && heldNets.includes(fromNet) ? fromNet : heldNets[0]) : undefined;
  const nets = toM.networks.filter((n) => n !== source && (!off.includes(n) || n === toNet));
  const network = toNet && nets.includes(toNet) ? toNet : (nets.find((n) => heldNets.includes(n)) ?? nets[0] ?? toM.networks[0]);

  // Moving one token between networks only uses what is on the source network.
  const pool = token && same ? { ...token, networks: token.networks!.filter((n) => n.network === source) } : token;
  const all = qtyOf(pool);
  const feeFor = (q: number) => quoteSwap(pool!, fromM, toM, q, network, source, drift);
  const full = pool ? feeFor(all) : null;
  const most = pool && full ? mostMovable(same ? tokens.map((t) => (t === token ? pool : t)) : tokens, pool, full.feeNetwork, full.networkFeeUsd, feeToken) : 0;
  const qty = review?.qty ?? (maxed ? most : parseFloat(text) || 0);
  const route = review?.route ?? (pool ? feeFor(Math.min(qty, all)) : null);
  const fee = route ? planFee(tokens, route.feeNetwork, route.networkFeeUsd, { symbol: from, qty }, feeToken) : null;

  const pickShare = (share: number) => {
    setMaxed(share === 1);
    setText(amountText(share === 1 ? most : all * share, fromM.priceUsd));
  };
  const theMost = { label: `Use the most you can: ${formatAmount(most, fromM.priceUsd)}`, run: () => pickShare(1) };
  const native = route ? networkById(route.feeNetwork) : null;

  const problem: Problem | null = !token && from === "musd" && spend.money.balanceUsd > 0
    ? { text: "Your dollars are in Money.", fix: { label: "Move some out first", run: () => router.push("/money/out") } }
    : !token
    ? { text: `You don't have any ${fromM.ticker} yet.`, fix: { label: `Buy ${fromM.ticker}`, run: () => router.push(`/buy?token=${from}`) } }
    : most <= 0
      ? { text: `The ${formatUsd(route!.networkFeeUsd)} fee is more than this ${fromM.ticker} is worth.`, fix: { label: `Add some ${native!.feeTicker} for fees`, run: () => router.push(`/buy?token=${native!.feeSymbol}`) } }
      : qty <= 0
        ? { text: "Enter how much to swap.", fix: { label: "Use half", run: () => pickShare(0.5) } }
        : qty > all + 1e-9
          ? { text: `You have ${formatTokenQty(all, fromM)}${same ? ` on ${source}` : ""}.`, fix: theMost }
          : !fee?.pay || (fee.pay.symbol === from && qty + fee.pay.qty > all + 1e-9)
            ? { text: "That leaves nothing to pay the network fee.", fix: theMost }
            : route!.getUsd < 0.01
              ? { text: "That's too little to swap. The fee would take it all.", fix: theMost }
              : null;

  const flip = () => {
    setFrom(to);
    setTo(from);
    setText(route && route.getQty > 0 ? amountText(route.getQty, toM.priceUsd) : "");
    setMaxed(false);
    setToNet(null);
    setFromNet(null);
  };

  const got = route ? formatTokenQty(route.getQty, toM) : "";
  const gave = formatTokenQty(qty, fromM);
  const big = route && route.impactPct >= IMPACT_WARN;
  const impact = route && big && (
    <Warning>
      <strong>This swap is large for this token.</strong> It would move the price by about {route.impactPct.toFixed(1)}%, which costs you around {formatUsd((route.fromUsd * route.impactPct) / 100)}. A smaller amount gets a better price.
    </Warning>
  );
  const routeLine = route?.crosses.length
    ? same
      ? `Same token, different network. ${source} to ${network}.`
      : `Some of this is on ${route.crosses.join(" and ")}. We move it to ${toMoney ? "Money" : network} in the same step.`
    : null;

  if (review && route && fee?.pay) {
    const total = route.networkFeeUsd + route.routeFeeUsd;
    const send = () => {
      recordUse(same ? "bridge" : "swap");
      const arrive: Effect = toMoney ? { t: "money", usd: Math.floor(route.getUsd * 100) / 100 } : { t: "token", symbol: to, network, qty: route.getQty };
      const draft: TxDraft = {
        label: same ? `Moving ${gave} to ${network}` : `Swapping ${fromM.ticker} for ${toM.ticker}`,
        resolveAfterMs: route.crosses.length ? 8_000 : 6_000,
        effects: [...spendEffects(same ? tokens.map((t) => (t === token ? pool! : t)) : tokens, from, qty, fee, same ? source : network), arrive],
        tx: {
          kind: same ? "bridge" : "swap",
          title: same ? `Bridged ${fromM.ticker}` : `Swapped ${fromM.ticker} for ${toM.ticker}`,
          detail: toMoney ? "To your Money account" : route.networks.length > 1 ? `${route.crosses.join(", ")} to ${network}` : network,
          amountUsd: Math.round(route.getUsd * 100) / 100,
          direction: "move",
          symbol: from,
          gave: { label: gave, usd: route.fromUsd, network: route.parts.map((p) => p.network).join(" and ") },
          got: { label: got, usd: route.getUsd, network: toMoney ? undefined : network },
          feeUsd: total,
          networks: route.networks,
          why: [routeLine?.replace("We move", "We moved").replace("is on", "was on"), fee.why, toMoney ? "It went straight to your Money account, where it earns." : null].filter(Boolean).join(" "),
          retry: intoMoney ? `/money/add?token=${from}` : `/swap?from=${from}&to=${to}&amount=${amountText(qty, fromM.priceUsd)}`,
          next: toMoney ? { label: "Open Money", href: "/money" } : { label: `See ${toM.ticker}`, href: `/token/${to}` },
        },
      };
      confirm(draft);
    };
    return (
      <FlowPage
        title={intoMoney ? "Review" : same ? "Review bridge" : "Review swap"}
        onBack={() => setReview(null)}
        footer={
          <MainButton networks={route.networks} onClick={send}>
            {intoMoney ? `Add ${got} to Money` : route.impactPct >= 10 ? "Swap anyway" : same ? `Move ${gave}` : `Swap ${fromM.ticker} for ${toM.ticker}`}
          </MainButton>
        }
      >
        {impact}
        <ReviewDetails
          leaves={{ value: gave, note: `About ${formatUsd(route.fromUsd)}` }}
          arrives={{ value: got, note: toMoney ? "In your Money account" : `About ${formatUsd(route.getUsd)}, on ${network}` }}
          feeUsd={total}
          feeNote={route.routeFeeUsd > 0 ? `${formatUsd(route.networkFeeUsd)} for the network and ${formatUsd(route.routeFeeUsd)} for the swap, already taken off what you get.` : route.crosses.length ? "Covers both networks." : undefined}
          fee={fee}
          onFee={setFeeToken}
          takes={route.crosses.length ? "About a minute" : networkById(network).takes}
          risks={[
            same ? "It can take longer when networks are busy. It still arrives." : "The price can move before it completes. If it moves more than 1%, the swap stops and you keep your tokens.",
            toM.stable ? `${toM.ticker} aims to stay worth $1, but it could fall below.` : `${toM.ticker} can lose value after you ${same ? "move" : "buy"} it.`,
          ]}
        />
        {routeLine && <p className="text-sm text-secondary">{routeLine}</p>}
      </FlowPage>
    );
  }

  const others = ALL_MARKETS.filter((m) => !m.unlisted && !m.rwa);
  const pick = (symbol: string) => {
    if (picking === "from") {
      setFrom(symbol);
      if (symbol === to && !bridge) setTo(defaultTo(symbol) === from ? defaultTo(symbol) : from);
      if (bridge) setTo(symbol);
    } else {
      setTo(symbol);
      if (symbol === from && !bridge) setFrom(tokens.some((t) => t.symbol === to) ? to : (tokens.find((t) => t.symbol !== symbol)?.symbol ?? from));
    }
    setText("");
    setMaxed(false);
    setToNet(null);
    setFromNet(null);
    setPicking(null);
  };

  return (
    <FlowPage
      title={title}
      footer={
        <MainButton
          networks={route?.networks}
          problem={problem}
          onClick={() => {
            setReview({ route: route!, qty });
            scrollPhoneToTop();
          }}
        >
          Review
        </MainButton>
      }
    >
      <ConditionBanner />
      <div className={`flex flex-col ${intoMoney ? "gap-2" : ""}`}>
        <AmountBox
          label={same ? "You move" : "You give"}
          value={text}
          invalid={qty > all + 1e-9}
          onChange={(v) => {
            setText(v);
            setMaxed(false);
          }}
          token={fromM}
          onToken={() => setPicking("from")}
          below={`${qty > 0 ? `About ${formatUsd(qty * fromM.priceUsd)} · ` : ""}You have ${money(all * fromM.priceUsd)}`}
        />
        {!same && !intoMoney && (
          <button type="button" onClick={flip} aria-label="Swap the other way around" className="z-[1] mx-auto -my-3 flex h-[44px] w-[44px] items-center justify-center rounded-full border border-border bg-raised text-accent hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent">
            <SwapIcon size={18} className="rotate-90" />
          </button>
        )}
        {!same && <AmountBox label="You get about" value={route && qty > 0 ? formatAmount(route.getQty, toM.priceUsd) : ""} token={toM} onToken={intoMoney ? undefined : () => setPicking("to")} readOnly below={route && qty > 0 ? `About ${formatUsd(route.getUsd)}` : toMoney ? "Goes to your Money account" : `On ${network}`} />}
      </div>
      {token && <QuickShares onPick={pickShare} />}
      {impact}
      {same && heldNets.length > 1 && <RadioPills legend="From" options={heldNets.map((n) => ({ id: n, label: n }))} value={source!} onChange={(n) => { setFromNet(n); setText(""); setMaxed(false); }} />}
      {!toMoney && nets.length > 1 && <RadioPills legend={same ? "To" : "Arrives on"} options={nets.map((n) => ({ id: n, label: n }))} value={network} onChange={setToNet} />}
      {!same && (
        <p className="flex items-center justify-between gap-3 text-sm text-muted">
          <RateLine fromM={fromM} toM={toM} drift={drift} />
          <span className="shrink-0">New rate in {left}s</span>
        </p>
      )}
      {routeLine && qty > 0 && <p className="text-sm text-secondary">{routeLine}</p>}

      <TokenSheet
        open={!!picking}
        onClose={() => setPicking(null)}
        title={picking === "from" ? (bridge ? "Move which token?" : "Swap from") : "Swap to"}
        owned={(picking === "from" ? usable : tokens).map(heldItem)}
        others={picking === "to" ? others.map((m) => ({ ...marketItem(m), hint: m.symbol === "musd" ? "Goes to Money and earns" : m.symbol === "send" ? "SEND · A token, not the action" : m.ticker })) : []}
        onPick={pick}
      />
    </FlowPage>
  );
}

function RateLine({ fromM, toM, drift }: { fromM: MarketInfo; toM: MarketInfo; drift: number }) {
  // Put the pricier token first, so the number is easy to read.
  const [a, b] = fromM.priceUsd >= toM.priceUsd ? [fromM, toM] : [toM, fromM];
  return (
    <span className="min-w-0">
      1 {a.ticker} = {formatTokenQty((a.priceUsd / b.priceUsd) * (1 + drift), b)}
    </span>
  );
}

/** A small, repeatable price wobble, refreshed on a timer and paused during review. */
function useRate(running: boolean) {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setS((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  const tick = Math.floor(s / REFRESH_S);
  return { drift: [0, 0.0004, -0.0003, 0.0002, -0.0005][tick % 5], left: REFRESH_S - (s % REFRESH_S) };
}
