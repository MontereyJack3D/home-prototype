"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { usePortfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";
import type { Suggestion } from "@/data/mock";
import { Header } from "@/components/Header";
import { BalanceBlock, HIDDEN } from "@/components/BalanceBlock";
import { SystemBanner } from "@/components/SystemBanner";
import { PendingPill } from "@/components/PendingPill";
import { ShortcutRow } from "@/components/ShortcutRow";
import { SectionHeader } from "@/components/SectionHeader";
import { PositionCard } from "@/components/PositionCard";
import { TokenRow } from "@/components/TokenRow";
import { SuggestionCard } from "@/components/SuggestionCard";
import { BottomNav } from "@/components/BottomNav";
import { CheckIcon } from "@/components/icons";
import { SkeletonRow } from "@/components/ui/Skeleton";

export function HomeScreen() {
  const router = useRouter();
  const { data, loading, refreshing } = usePortfolio();
  const privacy = useAppStore((s) => s.privacyMode);
  const togglePrivacy = useAppStore((s) => s.togglePrivacy);
  const shortcuts = useAppStore((s) => s.pinnedShortcuts[s.userState]);
  const pendingTx = useAppStore((s) => s.pendingTx);
  const isMuted = useAppStore((s) => s.isSuggestionMuted);
  const dismissSuggestion = useAppStore((s) => s.dismissSuggestion);
  useAppStore((s) => s.dismissedSuggestions); // re-render when a suggestion is muted

  const money = (n: number) => (privacy ? HIDDEN : formatUsd(n));

  // One suggestion at a time; safety always ranks first.
  const suggestion: Suggestion | undefined = data?.suggestions
    .filter((s) => s.kind === "safety" || !isMuted(s.type))
    .sort((a, b) => Number(b.kind === "safety") - Number(a.kind === "safety"))[0];

  const markPrice = (asset: string) => data?.watchlist.find((w) => w.ticker === asset)?.priceUsd;
  const hasPositions = !!data && (data.predictions.length > 0 || !!data.perps?.positions.length);

  return (
    <div className="flex min-h-full flex-col">
      <Header accountName={data?.accountName ?? null} unreadNotifications={data?.unreadNotifications} />

      <main className="flex flex-1 flex-col gap-6 px-4 pb-6">
        <div className="flex flex-col gap-3 pt-2">
          {data?.incident && <SystemBanner variant={data.incident.severity} message={data.incident.message} />}
          <div className="pt-2">
            <BalanceBlock
              totalUsd={loading || !data ? null : data.totals.totalUsd}
              changeUsd={data?.stated.todayChangeUsd}
              changePct={data?.stated.todayChangePct}
              privacy={privacy}
              onTogglePrivacy={togglePrivacy}
              refreshing={refreshing}
            />
          </div>
          {pendingTx && (
            <div>
              <PendingPill label={pendingTx.label} status={pendingTx.status} />
            </div>
          )}
        </div>

        <ShortcutRow actions={shortcuts} />

        {loading || !data ? (
          <section aria-busy="true" className="space-y-2">
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </section>
        ) : (
          <>
            {data.checklist && (
              <section aria-labelledby="setup-h">
                <SectionHeader id="setup-h" title="Get set up" />
                <ul className="rounded-card border border-border bg-surface px-4 py-2">
                  {data.checklist.map((c) => (
                    <li key={c.id} className="flex min-h-[44px] items-center gap-3">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                          c.done ? "border-gain bg-gain/15 text-gain" : "border-border"
                        }`}
                      >
                        {c.done && <CheckIcon size={14} strokeWidth={2.25} />}
                      </span>
                      <span className={c.done ? "text-muted line-through" : ""}>
                        {c.label}
                        {c.done && <span className="sr-only"> (done)</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {hasPositions && (
              <section aria-labelledby="positions-h" className="space-y-2">
                <SectionHeader
                  id="positions-h"
                  title="Positions"
                  value={money(data.totals.predictionsUsd + data.totals.perpsUsd)}
                />
                {data.perps?.positions.map((p) => (
                  <PositionCard
                    key={p.id}
                    variant="perp"
                    position={p}
                    markPrice={markPrice(p.asset)}
                    privacy={privacy}
                  />
                ))}
                {data.predictions.map((p) => (
                  <PositionCard key={p.id} variant="prediction" position={p} privacy={privacy} />
                ))}
              </section>
            )}

            {data.tokens.length > 0 && (
              <section aria-labelledby="tokens-h">
                <SectionHeader id="tokens-h" title="Tokens" value={money(data.totals.tokensUsd)} />
                <div className="-mx-2">
                  {data.tokens.map((t) => (
                    <TokenRow key={t.symbol} token={t} href={`/token/${t.symbol}`} privacy={privacy} />
                  ))}
                </div>
              </section>
            )}

            {suggestion && (
              <SuggestionCard
                suggestion={suggestion}
                onReview={() => router.push("/actions", { scroll: false })}
                onNotNow={() => dismissSuggestion(suggestion.type)}
              />
            )}
          </>
        )}

        <Link
          href="/home"
          className="flex min-h-[44px] items-center justify-center text-sm font-medium text-accent"
        >
          Find more in Explore
        </Link>
      </main>

      <BottomNav />
    </div>
  );
}
