"use client";

import Link from "next/link";
import { usePortfolio } from "@/lib/balanceService";
import { usePersona } from "@/lib/store";
import { groupByDay, timeOf } from "@/lib/timeline";
import { PendingPill } from "@/components/PendingPill";
import { SkeletonRow } from "@/components/ui/Skeleton";
import { TxRow } from "@/components/history/TxRow";

/** Every transaction, newest first, grouped by day. Anything in flight sits on top. */
export function HistoryList() {
  const { data } = usePortfolio();
  const pending = usePersona((p) => p.pending);

  if (!data) {
    return (
      <div aria-busy="true" aria-label="Loading" className="space-y-2">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }

  const inFlight = pending.filter((x) => x.accountId === data.accountId && x.status === "pending");
  const rows = data.transactions;
  const now = Math.max(data.loadedAt, rows[0]?.at ?? 0);
  const groups = groupByDay(rows, (r) => r.at, now);

  if (rows.length === 0 && inFlight.length === 0) {
    return (
      <div className="rounded-card border border-border bg-surface p-6 text-center">
        <p className="font-medium">No transactions yet</p>
        <p className="mt-1 text-sm text-secondary">When you add funds or make a move, it shows here.</p>
        <Link href="/buy" className="mt-4 inline-flex min-h-[44px] items-center rounded-pill bg-accent px-5 font-semibold text-bg">
          Add funds
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {inFlight.length > 0 && (
        <section aria-labelledby="h-pending">
          <h2 id="h-pending" className="mb-2 text-sm font-medium text-secondary">
            Pending
          </h2>
          <ul className="space-y-2">
            {inFlight.map((x) => (
              <li key={x.id}>
                <PendingPill label={x.label} status={x.status} href={`/receipt?id=${x.id}`} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {groups.map((g) => (
        <section key={g.label} aria-labelledby={`h-${g.label}`}>
          <h2 id={`h-${g.label}`} className="mb-1 text-sm font-medium text-secondary">
            {g.label}
          </h2>
          <ul className="divide-y divide-border">
            {g.items.map((t) => (
              <TxRow key={t.id} tx={t} when={timeOf(t.at)} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
