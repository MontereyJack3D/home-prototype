"use client";

import Link from "next/link";
import { useState } from "react";
import { useSpendable, type Portfolio } from "@/lib/balanceService";
import { predictionDraft } from "@/lib/firstMove";
import { planPay } from "@/lib/pay";
import { MainButton, ReviewDetails, secondaryCls, useConfirm } from "@/components/flow/kit";
import { PayWith } from "@/components/flow/PayWith";
import { formatUsd } from "@/lib/format";
import { HIDDEN } from "@/components/BalanceBlock";
import { BottomSheet } from "@/components/BottomSheet";
import { ChevronRightIcon } from "@/components/icons";
import { PREDICTIONS, sideCents as cents, TOPICS, type PredictionMarket, type Topic } from "@/data/explore";
import { useAppStore, usePersona } from "@/lib/store";
import { Amounts, card, Chips } from "./parts";

type Ticket = { market: PredictionMarket; side: "Yes" | "No" };

/** Real-world questions. Prices are chances, so 38 cents means a 38% chance. */
export function PredictRoom({ data, openId }: { data: Portfolio; openId: string | null }) {
  const [topic, setTopic] = useState<"All" | Topic>("All");
  const first = PREDICTIONS.find((m) => m.id === openId);
  const [ticket, setTicket] = useState<Ticket | null>(first ? { market: first, side: "Yes" } : null);
  const privacy = useAppStore((s) => s.privacyMode);
  const list = PREDICTIONS.filter((m) => topic === "All" || m.topic === topic);
  const open = data.predictions.length;
  const resolved = usePersona((p) => p.resolved);

  return (
    <div className="flex flex-col gap-4">
      {open > 0 && (
        <Link href="/home" className={`flex min-h-[52px] items-center gap-3 px-4 text-sm hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent ${card}`}>
          <span className="flex-1">
            You have {open} open {open === 1 ? "prediction" : "predictions"} on Home
          </span>
          <span className="font-display">{privacy ? HIDDEN : formatUsd(data.totals.predictionsUsd)}</span>
          <ChevronRightIcon size={16} className="text-muted" />
        </Link>
      )}
      <Chips label="Topic" options={TOPICS.map((t) => ({ id: t, label: t }))} value={topic} onChange={setTopic} />
      <ul className="flex flex-col gap-2">
        {list.map((m) => (
          <li key={m.id} className={`p-4 ${card}`}>
            <p className="text-xs text-muted">
              {m.topic} · {m.closes} · {m.volume}
            </p>
            <div className="mt-1 flex items-start justify-between gap-3">
              <h3 className="font-display text-base font-semibold leading-snug">
                <Link href={`/market?id=${m.id}`} className="-my-2 block rounded-card py-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent">
                  {m.question}
                </Link>
              </h3>
              <span className="shrink-0 text-right">
                <span className="block font-display text-lg font-semibold leading-tight">{m.yesCents}%</span>
                <span className="block text-xs text-muted">chance</span>
              </span>
            </div>
            {resolved[m.id] ? <p className="mt-3 text-sm text-secondary">Decided: {resolved[m.id]}</p> : <div className="mt-3 grid grid-cols-2 gap-2">
              {(["Yes", "No"] as const).map((side) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => setTicket({ market: m, side })}
                  aria-label={`Buy ${side} on ${m.question} at ${cents(m, side)} cents`}
                  className="flex min-h-[44px] items-center justify-between rounded-pill bg-raised px-4 text-sm font-semibold hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <span>{side}</span>
                  <span className="font-display font-medium text-secondary">{cents(m, side)}¢</span>
                </button>
              ))}
            </div>}
          </li>
        ))}
      </ul>
      <TicketSheet key={ticket ? `${ticket.market.id}-${ticket.side}` : "none"} ticket={ticket} onClose={() => setTicket(null)} />
    </div>
  );
}

/** Choose an amount, then review. Also opened from a market page. */
export function TicketSheet({ ticket, onClose }: { ticket: Ticket | null; onClose: () => void }) {
  const [amount, setAmount] = useState(10);
  const [reviewing, setReviewing] = useState(false);
  const [payId, setPayId] = useState<string | null>(null);
  const [feeId, setFeeId] = useState<string | null>(null);
  const spend = useSpendable();
  const confirm = useConfirm();
  const decided = usePersona((p) => !!ticket && !!p.resolved[ticket.market.id]);
  if (!ticket || !spend || decided) return null;
  const { market, side } = ticket;
  const wins = Math.floor((amount / (cents(market, side) / 100)) * 100) / 100;
  const pay = planPay(spend.tokens, amount, payId, "Network A", feeId);
  return (
    <BottomSheet open onClose={onClose} title={`${side}: ${market.question}`} inPhoneFrame>
      {reviewing ? (
        <div className="space-y-4">
          <ReviewDetails
            leavesLabel="You pay"
            leaves={{ value: pay.leaves, note: `Worth ${formatUsd(amount)}` }}
            arrivesLabel="You get"
            arrives={{ value: `${(amount / (cents(market, side) / 100)).toFixed(2)} ${side} shares`, note: `At ${cents(market, side)}¢ each. Each pays $1 if it's ${side}.` }}
            feeUsd={pay.feeUsd}
            fee={pay.fee}
            onFee={(symbol) => setFeeId(symbol)}
            takes="A few seconds"
            risks={[`If you're wrong, you lose all ${formatUsd(amount)}.`, "You can sell early, but the price may be lower than what you paid."]}
          />
          <MainButton
            networks={pay.networks}
            onClick={() => {
              onClose();
              confirm(predictionDraft(market.id, side, amount, pay));
            }}
          >
            Buy {side} for ${amount}
          </MainButton>
          <button type="button" onClick={() => setReviewing(false)} className={secondaryCls}>
            Change something
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <Amounts values={[5, 10, 25]} value={amount} onChange={setAmount} />
          <dl aria-live="polite" className="divide-y divide-border rounded-card border border-border bg-raised px-4 text-sm">
            <Row k={`If it's ${side}`} v={`You get ${formatUsd(wins)}`} good />
            <Row k="If it isn't" v={`You lose ${formatUsd(amount)}`} />
            <Row k="Decided by" v={market.settles} />
            <Row k="Before then" v="You can sell at the going price" />
          </dl>
          <PayWith plan={pay} onChange={setPayId} />
          <MainButton networks={pay.networks} onClick={() => setReviewing(true)}>
            Review {side} for ${amount}
          </MainButton>
          <p className="text-center text-xs text-muted">Sample prices, before fees. Nothing real is bought.</p>
        </div>
      )}
    </BottomSheet>
  );
}

function Row({ k, v, good }: { k: string; v: string; good?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="shrink-0 text-muted">{k}</dt>
      <dd className={`text-right ${good ? "font-medium text-gain" : ""}`}>{v}</dd>
    </div>
  );
}
