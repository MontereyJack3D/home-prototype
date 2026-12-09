"use client";

import Link from "next/link";
import type { Transaction, TxKind } from "@/data/mock";
import { usePortfolio } from "@/lib/balanceService";
import { useAppStore } from "@/lib/store";
import { formatUsd } from "@/lib/format";
import { atFrom, groupByDay, timeOf } from "@/lib/timeline";
import { HIDDEN } from "@/components/BalanceBlock";
import { PendingPill } from "@/components/PendingPill";
import { SkeletonRow } from "@/components/ui/Skeleton";
import {
  AlertTriangleIcon,
  BridgeIcon,
  CandlesIcon,
  CheckIcon,
  PlusIcon,
  ReceiveIcon,
  SendIcon,
  SwapIcon,
  TargetIcon,
  WalletIcon,
  type IconComponent,
} from "@/components/icons";

const ICON: Record<TxKind, IconComponent> = {
  receive: ReceiveIcon,
  send: SendIcon,
  buy: PlusIcon,
  swap: SwapIcon,
  bridge: BridgeIcon,
  predict: TargetIcon,
  payout: CheckIcon,
  perp: CandlesIcon,
  deposit: WalletIcon,
};

type Row = (Transaction & { at: number }) | { id: string; at: number; session: true; label: string };

/** Every transaction, newest first, grouped by day. Anything in flight sits on top. */
export function HistoryList() {
  const { data } = usePortfolio();
  const pendingTx = useAppStore((s) => s.pendingTx);
  const sessionTx = useAppStore((s) => s.sessionTx);
  const privacy = useAppStore((s) => s.privacyMode);

  if (!data) {
    return (
      <div aria-busy="true" aria-label="Loading" className="space-y-2">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }

  const now = data.loadedAt;
  const rows: Row[] = [
    ...sessionTx.map((t) => ({ id: t.id, at: t.at, session: true as const, label: t.label })),
    ...data.transactions.map((t) => ({ ...t, at: atFrom(now, t.minsAgo) })),
  ].sort((a, b) => b.at - a.at);
  const groups = groupByDay(rows, (r) => r.at, now);

  if (rows.length === 0 && !pendingTx) {
    return (
      <div className="rounded-card border border-border bg-surface p-6 text-center">
        <p className="font-medium">No transactions yet</p>
        <p className="mt-1 text-sm text-secondary">When you add funds or make a move, it shows here.</p>
        <Link
          href="/actions"
          className="mt-4 inline-flex min-h-[44px] items-center rounded-pill bg-accent px-5 font-semibold text-bg"
        >
          Add funds
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {pendingTx && (
        <section aria-labelledby="h-pending">
          <h2 id="h-pending" className="mb-2 text-sm font-medium text-secondary">
            Pending
          </h2>
          <PendingPill label={pendingTx.label} status={pendingTx.status} />
        </section>
      )}

      {groups.map((g) => (
        <section key={g.label} aria-labelledby={`h-${g.label}`}>
          <h2 id={`h-${g.label}`} className="mb-1 text-sm font-medium text-secondary">
            {g.label}
          </h2>
          <ul className="divide-y divide-border">
            {g.items.map((r) =>
              "session" in r ? (
                <TxRow
                  key={r.id}
                  Icon={CheckIcon}
                  title={r.label.replace(/^(\w+)ing\b/, (_, w: string) => past(w))}
                  detail={`Confirmed · ${timeOf(r.at)}`}
                  amount={null}
                />
              ) : (
                <TxRow
                  key={r.id}
                  Icon={r.failed ? AlertTriangleIcon : ICON[r.kind]}
                  title={r.title}
                  detail={`${r.detail} · ${timeOf(r.at)}`}
                  failed={r.failed}
                  amount={
                    privacy
                      ? HIDDEN
                      : `${r.direction === "in" ? "+" : r.direction === "out" ? "-" : ""}${formatUsd(r.amountUsd)}`
                  }
                  amountCls={r.failed ? "text-muted line-through" : r.direction === "in" ? "text-gain" : "text-fg"}
                />
              ),
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** "Send" -> "Sent", "Buy" -> "Bought", "Swapp" -> "Swapped": for labels like "Sending 0.002 ETH". */
function past(stem: string) {
  const irregular: Record<string, string> = { Send: "Sent", Buy: "Bought", Swapp: "Swapped" };
  return irregular[stem] ?? `${stem}ed`;
}

function TxRow({
  Icon,
  title,
  detail,
  amount,
  amountCls = "text-fg",
  failed,
}: {
  Icon: IconComponent;
  title: string;
  detail: string;
  amount: string | null;
  amountCls?: string;
  failed?: boolean;
}) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
          failed ? "bg-loss/15 text-loss" : "bg-raised text-secondary"
        }`}
      >
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-muted">{detail}</span>
      </span>
      {amount && <span className={`shrink-0 font-medium tabular-nums ${amountCls}`}>{amount}</span>}
    </li>
  );
}
