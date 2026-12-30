"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { predictionById, sideCents, type PredictionMarket } from "@/data/explore";
import type { Prediction } from "@/data/mock";
import type { Portfolio } from "@/lib/balanceService";
import { formatSignedUsd, formatUsd, pnlColor } from "@/lib/format";
import { sharesOf } from "@/lib/ledger";
import { RANGE_LABEL, type MarketInfo, type Range } from "@/lib/market";
import { useAppStore, usePersona } from "@/lib/store";
import { HIDDEN } from "@/components/BalanceBlock";
import { BottomSheet } from "@/components/BottomSheet";
import { EmptyState, FlowPage, Gate, MainButton, ReviewDetails, secondaryCls, useConfirm, useMoney } from "@/components/flow/kit";
import { ReviewRow } from "@/components/onboarding/parts";
import { TicketSheet } from "@/components/explore/PredictRoom";
import { PriceChart } from "@/components/token/PriceChart";

const SELL_FEE = 0.01;

/** The chance over time, shaped like a price so it can use the same chart. Sample data, the same every time. */
function chanceSeries(m: PredictionMarket): MarketInfo {
  let h = 7;
  for (const c of m.id) h = (h * 31 + c.charCodeAt(0)) % 997;
  const wob = (n: number, max: number) => (((h * n) % 200) / 100 - 1) * max;
  return { symbol: m.id, ticker: "Yes", name: m.question, priceUsd: m.yesCents, changePct: { "1H": wob(3, 1), "1D": wob(7, 4), "1W": wob(11, 10), "1M": wob(13, 18), "1Y": wob(17, 28) }, marketCapUsd: 0, volume24hUsd: 0, supply: 0, athUsd: 0, about: "", networks: ["Network A"] };
}

const asPct = (n: number) => `${Math.round(Math.min(99, Math.max(1, n)))}%`;

/** One market: the chance now and over time, how it is decided, when it closes, and what I hold in it. */
export function MarketScreen() {
  const id = useSearchParams().get("id") ?? "";
  const m = predictionById(id);
  return (
    <FlowPage title="Prediction" subtitle={m?.topic}>
      <Gate what="this market">
        {(data) => (m ? <Market key={id} m={m} data={data} /> : <EmptyState title="No market here" body="It may have closed, or the link is wrong." action={{ label: "See open markets", href: "/explore?room=predict" }} />)}
      </Gate>
    </FlowPage>
  );
}

function Market({ m, data }: { m: PredictionMarket; data: Portfolio }) {
  const [range, setRange] = useState<Range>("1M");
  const [scrub, setScrub] = useState<{ price: number; label: string } | null>(null);
  const [buying, setBuying] = useState<"Yes" | "No" | null>(null);
  const [selling, setSelling] = useState<Prediction | null>(null);
  const series = useMemo(() => chanceSeries(m), [m]);
  const decided = usePersona((p) => p.resolved[m.id]);
  const money = useMoney();
  const privacy = useAppStore((s) => s.privacyMode);
  const mine = data.predictions.filter((p) => p.marketId === m.id);

  return (
    <>
      <section aria-label="Chance">
        <h2 className="font-display text-xl font-semibold leading-snug">{m.question}</h2>
        {decided ? (
          <p className="mt-2 rounded-card border border-accent/30 bg-accent/10 p-3 text-sm">
            <span className="font-semibold">Decided: {decided}.</span> Each {decided} share paid $1. The other side paid nothing.
          </p>
        ) : (
          <>
            <p className="mt-2 font-display text-4xl font-semibold tabular-nums">{asPct(scrub?.price ?? m.yesCents)}</p>
            <p aria-live="polite" className="text-sm text-muted">
              {scrub ? scrub.label : `chance of Yes. ${RANGE_LABEL[range]} it was ${asPct(m.yesCents / (1 + series.changePct[range] / 100))}`}
            </p>
          </>
        )}
      </section>

      <PriceChart market={series} range={range} onRange={setRange} onScrub={setScrub} format={asPct} what="chance of Yes" />

      {mine.map((p) => (
        <section key={p.id} aria-label={`Your ${p.side} shares`} className="rounded-card border border-border bg-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <span>
              <span className="block font-medium">Your {p.side} shares</span>
              <span className="block text-sm text-muted">
                {privacy ? HIDDEN : `${sharesOf(p).toFixed(2)} shares. Pays ${formatUsd(sharesOf(p))} if it's ${p.side}.`}
              </span>
            </span>
            <span className="text-right">
              <span className="block font-display font-semibold">{money(p.valueUsd)}</span>
              <span className={`block text-sm ${privacy ? "text-muted" : pnlColor(p.pnlUsd)}`}>{privacy ? HIDDEN : formatSignedUsd(p.pnlUsd)}</span>
            </span>
          </div>
          <button type="button" onClick={() => setSelling(p)} className={`mt-3 ${secondaryCls}`}>
            Sell early
          </button>
        </section>
      ))}

      {!decided && (
        <div className="grid grid-cols-2 gap-2">
          {(["Yes", "No"] as const).map((side) => (
            <button key={side} type="button" onClick={() => setBuying(side)} aria-label={`Buy ${side} at ${sideCents(m, side)} cents`} className="flex min-h-[52px] items-center justify-between rounded-pill bg-raised px-5 font-semibold hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent">
              <span>Buy {side}</span>
              <span className="font-display font-medium text-secondary">{sideCents(m, side)}¢</span>
            </button>
          ))}
        </div>
      )}

      <section aria-labelledby="how-h">
        <h2 id="how-h" className="font-display text-lg font-semibold">
          How it works
        </h2>
        <dl className="mt-2 divide-y divide-border rounded-card border border-border px-4 text-sm">
          <ReviewRow label="Decided by" value={m.settles} />
          <ReviewRow label="Trading" value={m.closes} />
          <ReviewRow label="Size" value={m.volume} />
          <ReviewRow label="If you're right" value="Each share pays $1" note="Paid to your wallet on its own. Nothing to claim." />
          <ReviewRow label="If you're wrong" value="Your shares pay nothing" note="You can't lose more than you put in." />
        </dl>
        <p className="mt-2 text-xs text-muted">Sample market with made-up prices.</p>
      </section>

      {buying && <TicketSheet key={buying} ticket={{ market: m, side: buying }} onClose={() => setBuying(null)} />}
      {selling && <SellSheet m={m} p={selling} onClose={() => setSelling(null)} />}
    </>
  );
}

function SellSheet({ m, p, onClose }: { m: PredictionMarket; p: Prediction; onClose: () => void }) {
  const [share, setShare] = useState(100);
  const confirm = useConfirm();
  const busy = usePersona((x) => x.pending.some((t) => t.about === m.id && t.status === "pending"));
  const all = share === 100;
  const shares = (sharesOf(p) * share) / 100;
  const worth = Math.round(((p.valueUsd * share) / 100) * 100) / 100;
  const feeUsd = Math.max(0.01, Math.round(worth * SELL_FEE * 100) / 100);
  const get = Math.max(0, Math.round((worth - feeUsd) * 100) / 100);
  const result = (p.pnlUsd * share) / 100;
  return (
    <BottomSheet open onClose={onClose} title={`Sell ${p.side} early`} inPhoneFrame>
      <div className="space-y-4">
        <div role="radiogroup" aria-label="How much to sell" className="grid grid-cols-3 gap-2">
          {[25, 50, 100].map((s) => (
            <button key={s} type="button" role="radio" aria-checked={s === share} onClick={() => setShare(s)} className={`min-h-[44px] rounded-pill border text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${s === share ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"}`}>
              {s === 100 ? "All" : `${s}%`}
            </button>
          ))}
        </div>
        <ReviewDetails
          leaves={{ value: `${shares.toFixed(2)} ${p.side} shares`, note: `At ${p.marketPct}¢ each` }}
          arrives={{ value: `${get.toFixed(2)} USDC`, note: `${formatSignedUsd(result)} compared with what you paid, before the fee.` }}
          feeUsd={feeUsd}
          feeNote="Taken off what you get. The network fee is included."
          takes="A few seconds"
          risks={["The price can move before it completes, so you may get a little less.", `If it ends up ${p.side}, these shares would have paid ${formatUsd(shares)}.`]}
        />
        <MainButton
          networks={["Network A"]}
          problem={busy ? { text: "Another trade in this market is on its way. Wait a few seconds." } : null}
          onClick={() => {
            onClose();
            confirm({
              label: `Selling ${p.side} · ${m.question.length > 24 ? `${m.question.slice(0, 22).trim()}…` : m.question}`,
              about: m.id,
              effects: [all ? { t: "predictionClose", id: p.id } : { t: "prediction", marketId: m.id, side: p.side, shares: -shares, costUsd: 0 }, { t: "token", symbol: "usdc", network: "Network A", qty: get }],
              tx: { kind: "predict", title: `Sold ${p.side} · ${m.question}`, detail: `${shares.toFixed(2)} shares at ${p.marketPct}¢`, amountUsd: get, direction: "in", gave: { label: `${shares.toFixed(2)} ${p.side} shares`, usd: worth }, got: { label: `${get.toFixed(2)} USDC`, usd: get, network: "Network A" }, feeUsd, networks: ["Network A"], why: `You sold before it was decided, so you got the going price of ${p.marketPct}¢ a share, not $1.`, next: { label: "See the market", href: `/market?id=${m.id}` } },
            });
          }}
        >
          Sell for {formatUsd(get)}
        </MainButton>
      </div>
    </BottomSheet>
  );
}
