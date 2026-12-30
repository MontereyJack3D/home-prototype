"use client";

import Link from "next/link";
import type { Transaction, TxKind } from "@/data/mock";
import { useAppStore } from "@/lib/store";
import { formatUsd } from "@/lib/format";
import { HIDDEN } from "@/components/BalanceBlock";
import {
  AlertTriangleIcon,
  BridgeIcon,
  CandlesIcon,
  CashIcon,
  CheckIcon,
  CloseIcon,
  GlobeIcon,
  LayersIcon,
  PlusIcon,
  ReceiveIcon,
  SavingsIcon,
  SendIcon,
  SwapIcon,
  TargetIcon,
  WalletIcon,
  type IconComponent,
} from "@/components/icons";

export const TX_ICON: Record<TxKind, IconComponent> = {
  receive: ReceiveIcon,
  send: SendIcon,
  buy: PlusIcon,
  sell: CashIcon,
  swap: SwapIcon,
  bridge: BridgeIcon,
  predict: TargetIcon,
  payout: CheckIcon,
  perp: CandlesIcon,
  deposit: WalletIcon,
  stake: LayersIcon,
  vote: CheckIcon,
  site: GlobeIcon,
  collect: LayersIcon,
  money: SavingsIcon,
};

/** One transaction. Opens its receipt. */
export function TxRow({ tx, when }: { tx: Transaction; when: string }) {
  const privacy = useAppStore((s) => s.privacyMode);
  const off = tx.failed || tx.canceled;
  const Icon = tx.failed ? AlertTriangleIcon : tx.canceled ? CloseIcon : TX_ICON[tx.kind];
  const sign = tx.direction === "in" ? "+" : tx.direction === "out" ? "-" : "";
  // Disconnecting a site or voting moves nothing, so it has no amount.
  const amount = tx.amountUsd > 0 ? (privacy ? HIDDEN : `${sign}${formatUsd(tx.amountUsd)}`) : null;
  return (
    <li>
      <Link
        href={`/receipt?id=${encodeURIComponent(tx.id)}`}
        className="-mx-2 flex min-h-[60px] items-center gap-3 rounded-card px-2 py-3 hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${tx.failed ? "bg-loss/15 text-loss" : "bg-raised text-secondary"}`}>
          <Icon size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{tx.title}</span>
          <span className="block text-sm text-muted">
            {tx.canceled ? "Canceled" : tx.detail} · {when}
          </span>
        </span>
        {amount && (
          <span className={`shrink-0 font-medium tabular-nums ${off ? "text-muted line-through" : tx.direction === "in" ? "text-gain" : "text-fg"}`}>{amount}</span>
        )}
      </Link>
    </li>
  );
}
