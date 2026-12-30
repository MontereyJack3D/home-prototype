"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Transaction, TxDetails, TxSide } from "@/data/mock";
import { usePortfolio, useSpendable } from "@/lib/balanceService";
import { leave, planFee, takeFrom } from "@/lib/fees";
import { formatUsd, smallUsd } from "@/lib/format";
import { entryToTx, type PendingTx } from "@/lib/ledger";
import { shortAddress } from "@/lib/market";
import { useAppStore, usePersona } from "@/lib/store";
import { dayLabel, timeOf } from "@/lib/timeline";
import { HIDDEN } from "@/components/BalanceBlock";
import { BottomSheet } from "@/components/BottomSheet";
import { ConditionBanner, LoadError } from "@/components/ConditionNotice";
import { AlertTriangleIcon, CheckIcon, ChevronRightIcon, CloseIcon, CopyIcon, InfoIcon, ShareIcon, SpinnerIcon } from "@/components/icons";
import { TX_ICON } from "@/components/history/TxRow";
import { EmptyState, FlowPage, primaryCls, secondaryCls } from "@/components/flow/kit";
import { ReviewRow } from "@/components/onboarding/parts";
import { SkeletonRow } from "@/components/ui/Skeleton";

const SPEED_UP_USD = 0.02;

/**
 * The end of every flow, and what every Activity row opens. While something is
 * in flight it shows that; the moment it confirms, the same screen is the receipt.
 */
export function ReceiptScreen() {
  const id = useSearchParams().get("id") ?? "";
  const condition = useAppStore((s) => s.condition);
  const { data } = usePortfolio();
  const pending = usePersona((p) => p.pending.find((x) => x.id === id && x.status === "pending"));
  const entry = usePersona((p) => p.ledger.find((e) => e.id === id));

  if (condition === "error")
    return (
      <FlowPage title="Receipt">
        <LoadError what="this receipt" />
      </FlowPage>
    );
  if (!data || condition === "loading")
    return (
      <FlowPage title="Receipt">
        <section aria-busy="true" aria-label="Loading" className="space-y-2">
          <SkeletonRow />
          <SkeletonRow />
        </section>
      </FlowPage>
    );
  if (pending) return <InFlight key={id} tx={pending} />;

  // Sample transactions, this account's, then anything from another account.
  const done = data.transactions.find((t) => t.id === id) ?? (entry && { ...entryToTx(entry), at: entry.at });
  if (!done)
    return (
      <FlowPage title="Receipt">
        <EmptyState title="No receipt here" body="This transaction belongs to another account, or the demo was reset." action={{ label: "See all activity", href: "/history" }} />
      </FlowPage>
    );
  return <Receipt key={id} tx={done} now={Math.max(data.loadedAt, done.at)} />;
}

const Banner = () => (
  <div className="empty:hidden">
    <ConditionBanner />
  </div>
);

// ---------- In flight ----------

function InFlight({ tx }: { tx: PendingTx }) {
  const [asking, setAsking] = useState<"speed" | "cancel" | null>(null);
  const speedUp = useAppStore((s) => s.speedUp);
  const cancel = useAppStore((s) => s.cancelPending);
  const offline = useAppStore((s) => s.condition === "offline");
  const spend = useSpendable();
  const network = tx.tx.networks?.[0] ?? "Network A";
  const fee = planFee(spend?.tokens ?? [], network, SPEED_UP_USD, null);

  const faster = () => {
    const payer = spend?.tokens.find((t) => t.symbol === fee.pay?.symbol);
    speedUp(tx.id, payer && fee.pay ? { usd: SPEED_UP_USD, effects: leave(payer.symbol, takeFrom(payer, fee.pay.qty, network)) } : null);
    setAsking(null);
  };

  return (
    <FlowPage title="On its way">
      <Banner />
      <section className="flex flex-col items-center gap-3 pt-4 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-warning/15 text-warning">
          <SpinnerIcon size={28} className="animate-spin motion-reduce:animate-none" />
        </span>
        <h2 className="font-display text-2xl font-semibold">{tx.label}</h2>
        <p role="status" className="text-sm text-secondary">
          {tx.fast ? "Sped up. It should be done in a moment." : "Waiting for the network. This usually takes a few seconds."} You can leave this screen.
        </p>
      </section>
      <dl className="divide-y divide-border rounded-card border border-border bg-surface px-4 text-sm">
        <Sides tx={tx.tx} hide={false} live />
        <ReviewRow label="Total fee" value={feeText(tx.tx)} />
        {tx.tx.arrives && <ReviewRow label="Arrives" value={tx.tx.arrives} />}
      </dl>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={offline || tx.fast} onClick={() => setAsking("speed")} className={secondaryCls}>
          {tx.fast ? "Sped up" : "Speed up"}
        </button>
        <button type="button" disabled={offline} onClick={() => setAsking("cancel")} className={secondaryCls}>
          Cancel it
        </button>
      </div>
      {offline && <p className="text-center text-sm text-muted">You&apos;re offline, so this can&apos;t be changed right now. It keeps going without you.</p>}
      <Link href="/home" className={primaryCls}>
        Go to Home
      </Link>

      <BottomSheet open={asking === "speed"} onClose={() => setAsking(null)} title="Speed it up?" inPhoneFrame>
        <div className="space-y-4">
          <p className="text-sm text-secondary">
            Paying the network a little more moves you up the line.{" "}
            {fee.pay ? `It costs ${smallUsd(SPEED_UP_USD)} extra, from your ${fee.pay.ticker}.` : "You have nothing to pay it with yet, so this one is on us."}
          </p>
          <button type="button" onClick={faster} className={primaryCls}>
            {fee.pay ? `Speed up for ${smallUsd(SPEED_UP_USD)}` : "Speed up for free"}
          </button>
        </div>
      </BottomSheet>
      <BottomSheet open={asking === "cancel"} onClose={() => setAsking(null)} title="Cancel it?" inPhoneFrame>
        <div className="space-y-4">
          <p className="text-sm text-secondary">It hasn&apos;t gone through yet, so nothing leaves your wallet and there is no fee.</p>
          <button
            type="button"
            onClick={() => {
              cancel(tx.id);
              setAsking(null);
            }}
            className={primaryCls}
          >
            Yes, cancel it
          </button>
          <button type="button" onClick={() => setAsking(null)} className={secondaryCls}>
            Keep it going
          </button>
        </div>
      </BottomSheet>
    </FlowPage>
  );
}

// ---------- Receipt ----------

const feeText = (tx: TxDetails) => (tx.feeUsd ? formatUsd(tx.feeUsd) : "No fee");

function Sides({ tx, hide, live }: { tx: TxDetails; hide: boolean; live?: boolean }) {
  const row = (label: string, side: TxSide | undefined, crossed: boolean) =>
    side && (
      <ReviewRow
        label={label}
        value={<span className={crossed ? "text-muted line-through" : ""}>{hide ? HIDDEN : side.label}</span>}
        note={[side.usd !== undefined && !side.label.startsWith("$") && !hide ? `About ${formatUsd(side.usd)}` : null, side.network ? `on ${side.network}` : null].filter(Boolean).join(" ") || undefined}
      />
    );
  const off = !!(tx.failed || tx.canceled);
  return (
    <>
      {row(off ? "Would have left" : live ? "You give" : "You gave", tx.gave, off)}
      {row(off ? "Would have arrived" : tx.kind === "send" ? (live ? "They get" : "They got") : live ? "You get" : "You got", tx.got, off)}
    </>
  );
}

function sampleId(id: string) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  let out = "0x";
  for (let i = 0; out.length < 42; i++) {
    h = Math.imul(h ^ id.charCodeAt(i % id.length) ^ i, 16777619);
    out += (h >>> 0).toString(16).padStart(8, "0");
  }
  return out.slice(0, 42);
}

function Receipt({ tx, now }: { tx: Transaction & { at: number }; now: number }) {
  const privacy = useAppStore((s) => s.privacyMode);
  const [shown, setShown] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const hide = privacy && !shown;
  const off = tx.failed || tx.canceled;
  const Icon = tx.failed ? AlertTriangleIcon : tx.canceled ? CloseIcon : TX_ICON[tx.kind];
  const code = sampleId(tx.id);
  const status = tx.failed ? "Didn't go through" : tx.canceled ? "Canceled" : "Done";

  const copy = async (text: string, said: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Blocked in some browsers. Still confirm, it is a demo.
    }
    setNote(said);
  };
  const share = async () => {
    const text = `${tx.title}. ${status}. Sample ID ${shortAddress(code)}`;
    if (navigator.share) {
      try {
        await navigator.share({ text });
      } catch {
        // They changed their mind.
      }
      return;
    }
    void copy(text, "Copied. Paste it anywhere to share.");
  };

  return (
    <FlowPage title="Receipt">
      <Banner />
      <section className="flex flex-col items-center gap-3 pt-4 text-center">
        <span className={`flex h-16 w-16 items-center justify-center rounded-full ${tx.failed ? "bg-loss/15 text-loss" : off ? "bg-raised text-secondary" : "bg-gain/15 text-gain"}`}>
          <Icon size={28} strokeWidth={2} />
        </span>
        <h2 className="font-display text-2xl font-semibold leading-tight">{tx.title}</h2>
        <p role="status" className={`flex items-center gap-1 text-sm font-medium ${tx.failed ? "text-loss" : off ? "text-secondary" : "text-gain"}`}>
          {!off && <CheckIcon size={16} strokeWidth={2.25} />}
          {status}
        </p>
      </section>

      {tx.why && (
        <p className="flex gap-3 rounded-card border border-accent/30 bg-accent/10 p-3 text-sm">
          <InfoIcon size={18} className="mt-0.5 shrink-0 text-accent" />
          <span>{hide ? tx.why.replace(/\$?\d[\d,.]*¢?/g, "••") : tx.why}</span>
        </p>
      )}

      <dl className="divide-y divide-border rounded-card border border-border bg-surface px-4 text-sm">
        <Sides tx={tx} hide={hide} />
        <ReviewRow label={off ? "Fee charged" : "Total fee"} value={feeText(tx)} />
        {tx.who && <ReviewRow label={tx.direction === "in" ? "From" : "To"} value={tx.who.startsWith("0x") && tx.who.length > 20 ? shortAddress(tx.who) : tx.who} />}
        {!!tx.networks?.length && <ReviewRow label={tx.networks.length > 1 ? "Networks" : "Network"} value={tx.networks.join(", ")} />}
        {tx.arrives && !off && <ReviewRow label="Arrives" value={tx.arrives} />}
        <ReviewRow label="When" value={`${dayLabel(tx.at, now)}, ${timeOf(tx.at)}`} />
        <div className="flex items-center justify-between gap-4 py-1">
          <dt className="text-muted">Sample ID</dt>
          <dd>
            <button type="button" onClick={() => copy(code, "ID copied.")} aria-label="Copy sample ID" className="-mr-2 flex min-h-[44px] items-center gap-2 rounded-pill px-2 font-mono text-sm text-accent hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
              {shortAddress(code)}
              <CopyIcon size={16} />
            </button>
          </dd>
        </div>
      </dl>
      <p role="status" className={note ? "text-center text-sm text-secondary" : "sr-only"}>
        {note}
      </p>

      <div className="flex flex-col gap-2">
        {hide && (
          <button type="button" onClick={() => setShown(true)} className={secondaryCls}>
            Show amounts
          </button>
        )}
        {off && tx.retry ? (
          <Link href={tx.retry} className={primaryCls}>
            Try again
          </Link>
        ) : (
          tx.next &&
          !off && (
            <Link href={tx.next.href} className={primaryCls}>
              {tx.next.label}
              <ChevronRightIcon size={18} />
            </Link>
          )
        )}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={share} className={`${secondaryCls} gap-2`}>
            <ShareIcon size={18} />
            Share
          </button>
          <Link href="/home" className={secondaryCls}>
            Home
          </Link>
        </div>
      </div>
    </FlowPage>
  );
}
