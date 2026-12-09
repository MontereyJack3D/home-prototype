"use client";

import { usePortfolio } from "@/lib/balanceService";
import { useAppStore } from "@/lib/store";
import { formatUsd } from "@/lib/format";
import { Skeleton, SkeletonRow } from "@/components/ui/Skeleton";

/** Token total and by-network split, read from the same service as Home. Full drawer comes later. */
export function TokenDetail({ symbol }: { symbol: string }) {
  const { data, loading } = usePortfolio();
  const privacy = useAppStore((s) => s.privacyMode);
  const money = (n: number) => (privacy ? "••••" : formatUsd(n));

  if (loading || !data) return <TokenDetailSkeleton />;

  const token = data.tokens.find((t) => t.symbol === symbol);
  if (!token) {
    return (
      <main className="px-4 py-6 text-sm text-secondary">
        This account does not hold {symbol.toUpperCase()}.
      </main>
    );
  }

  return (
    <main className="space-y-6 px-4 py-6">
      <div>
        <p className="text-sm text-muted">{token.name}</p>
        <p className="font-display text-4xl font-semibold">{money(token.valueUsd)}</p>
      </div>
      {token.networks && (
        <section className="rounded-card border border-border bg-surface p-4">
          <h2 className="mb-2 font-display font-semibold">By network</h2>
          <ul className="divide-y divide-border">
            {token.networks.map((n) => (
              <li key={n.network} className="flex min-h-[48px] items-center justify-between">
                <span>
                  <span className="block">{n.network}</span>
                  <span className="block text-sm text-muted">
                    {privacy ? "••••" : `${n.amount} ${token.ticker}`}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block">{money(n.valueUsd)}</span>
                  <span className="block text-sm text-muted">
                    {Math.round((n.valueUsd / token.valueUsd) * 100)}%
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

export function TokenDetailSkeleton() {
  return (
    <main className="space-y-4 px-4 py-6" aria-busy="true">
      <Skeleton className="h-10 w-40" />
      <SkeletonRow />
      <SkeletonRow />
    </main>
  );
}
