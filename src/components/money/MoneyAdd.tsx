"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { Portfolio } from "@/lib/balanceService";
import { marketBySymbol } from "@/lib/market";
import { ConditionBanner } from "@/components/ConditionNotice";
import { CardIcon, ChevronRightIcon } from "@/components/icons";
import { FlowGate, FlowPage, Fresh, heldItem, TokenChooser } from "@/components/flow/kit";
import { SwapFlow } from "@/components/swap/SwapFlow";

/** Add to Money. Starts from tokens already held; a card or bank is the second option. */
export function MoneyAdd() {
  const symbol = useSearchParams().get("token");
  return (
    <Fresh key={symbol}>
      <FlowGate title="Add to Money" what="your tokens">
        {(spend) => (spend.tokens.some((t) => t.symbol === symbol) ? <SwapFlow intoMoney /> : <Pick spend={spend} />)}
      </FlowGate>
    </Fresh>
  );
}

function Pick({ spend }: { spend: Portfolio }) {
  const router = useRouter();
  // Dollars first: nothing about them changes except that they start to earn.
  const rank = (s: string) => Number(!!marketBySymbol(s)?.stable);
  const tokens = [...spend.tokens].sort((a, b) => rank(b.symbol) - rank(a.symbol) || b.valueUsd - a.valueUsd);
  return (
    <FlowPage title="Add to Money">
      <ConditionBanner />
      {tokens.length > 0 && (
        <section aria-labelledby="own-h">
          <h2 id="own-h" className="mb-2 text-sm font-medium text-secondary">
            Use tokens you have
          </h2>
          <TokenChooser owned={tokens.map((t) => ({ ...heldItem(t), hint: rank(t.symbol) ? `${t.ticker} · Already dollars` : `${t.ticker} · Swapped to dollars` }))} onPick={(s) => router.push(`/money/add?token=${s}`)} />
        </section>
      )}
      <section aria-labelledby="buy-h">
        <h2 id="buy-h" className="mb-2 text-sm font-medium text-secondary">
          {tokens.length > 0 ? "Or bring in new dollars" : "Bring in dollars"}
        </h2>
        <Link href="/buy?token=musd" className="flex min-h-[64px] items-center gap-3 rounded-card border border-border bg-surface px-4 hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
          <CardIcon size={20} className="text-secondary" />
          <span className="flex-1">
            <span className="block font-medium">Card or bank</span>
            <span className="block text-sm text-muted">Buy digital dollars</span>
          </span>
          <ChevronRightIcon size={16} className="text-muted" />
        </Link>
      </section>
    </FlowPage>
  );
}
