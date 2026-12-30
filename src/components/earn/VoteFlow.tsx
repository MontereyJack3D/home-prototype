"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { PROPOSALS, type Proposal } from "@/data/explore";
import type { Portfolio } from "@/lib/balanceService";
import { qtyOf } from "@/lib/fees";
import { formatTokenQty, marketBySymbol } from "@/lib/market";
import { useAppStore } from "@/lib/store";
import { CheckIcon } from "@/components/icons";
import { ConditionBanner } from "@/components/ConditionNotice";
import { EmptyState, FlowGate, FlowPage, Fresh, MainButton, ReviewDetails, useConfirm } from "@/components/flow/kit";
import { ChoiceGroup } from "@/components/onboarding/parts";
import { card } from "@/components/explore/parts";

type Side = "For" | "Against" | "Skip";

/** Vote with a token you hold. It is free, and the tokens never leave the wallet. */
export function VoteFlow() {
  const symbol = useSearchParams().get("token") ?? "op";
  return (
    <Fresh key={symbol}>
      <FlowGate title="Vote" what="your tokens">
        {(spend, data) => <Vote symbol={symbol} data={data} />}
      </FlowGate>
    </Fresh>
  );
}

function Vote({ symbol, data }: { symbol: string; data: Portfolio }) {
  const [open, setOpen] = useState<Proposal | null>(null);
  const [side, setSide] = useState<Side>("For");
  const [reviewing, setReviewing] = useState(false);
  const patch = useAppStore((s) => s.patch);
  const confirm = useConfirm();
  const list = PROPOSALS[symbol];
  const m = marketBySymbol(symbol);
  const token = data.tokens.find((t) => t.symbol === symbol);
  const votes = qtyOf(token);

  if (!list || !m)
    return (
      <FlowPage title="Vote">
        <EmptyState title="Nothing to vote on" body={`${m?.name ?? "This token"} has no open votes. OP does.`} action={{ label: "See OP votes", href: "/vote?token=op" }} />
      </FlowPage>
    );
  if (votes <= 0)
    return (
      <FlowPage title="Vote">
        <EmptyState title={`You need some ${m.ticker} to vote`} body={`Each ${m.ticker} is one vote. Voting doesn't use it up.`} action={{ label: `Buy ${m.ticker}`, href: `/buy?token=${symbol}` }} />
      </FlowPage>
    );

  const mine = (p: Proposal) => data.transactions.find((t) => t.kind === "vote" && !t.canceled && !t.failed && t.title.endsWith(p.title));

  if (open && reviewing)
    return (
      <FlowPage
        title="Review"
        subtitle="Your vote"
        onBack={() => setReviewing(false)}
        footer={
          <MainButton
            onClick={() => {
              patch((p) => ({ sites: p.sites.some((x) => x.siteId === "townhall") ? p.sites.map((x) => (x.siteId === "townhall" ? { ...x, lastUsed: "Just now" } : x)) : [{ id: "a-townhall", siteId: "townhall", lastUsed: "Just now", access: "Can see your address", accountId: p.accountId }, ...p.sites] }));
              confirm({
                label: `Voting on ${open.title}`,
                about: `vote-${open.id}`,
                effects: [],
                tx: { kind: "vote", title: `Voted ${side === "Skip" ? "to skip" : side.toLowerCase()}: ${open.title}`, detail: `${formatTokenQty(votes, m)} of votes`, amountUsd: 0, direction: "move", symbol, siteId: "townhall", who: "Townhall", gave: { label: "Nothing" }, got: { label: "Your vote is counted" }, feeUsd: 0, why: `Voting is a signature, not a transfer, so there is no fee. Your ${m.ticker} never left your wallet.`, next: { label: "See the other votes", href: `/vote?token=${symbol}` } },
              });
            }}
          >
            Send my vote
          </MainButton>
        }
      >
        <ConditionBanner />
        <ReviewDetails
          leavesLabel="Leaves your wallet"
          leaves={{ value: "Nothing", note: `Your ${m.ticker} stays where it is.` }}
          arrivesLabel="Your vote"
          arrives={{ value: side === "Skip" ? "No opinion" : side, note: `${open.title}. Counts as ${formatTokenQty(votes, m)}.` }}
          feeUsd={0}
          takes="A few seconds"
          risks={["Votes are public, next to your address.", "You can't change it once it's counted.", "Townhall will see your address."]}
        />
      </FlowPage>
    );

  if (open)
    return (
      <FlowPage title="Vote" subtitle={open.ends} onBack={() => setOpen(null)} footer={<MainButton onClick={() => setReviewing(true)}>Review my vote</MainButton>}>
        <ConditionBanner />
        <section>
          <h2 className="font-display text-xl font-semibold leading-snug">{open.title}</h2>
          <p className="mt-2 text-sm text-secondary">{open.about}</p>
          <Tally p={open} />
        </section>
        <ChoiceGroup
          legend="Your vote"
          name="vote"
          layout="card"
          options={[
            { value: "For", label: "For", hint: open.yes },
            { value: "Against", label: "Against", hint: open.no },
            { value: "Skip", label: "No opinion", hint: "You're counted as taking part" },
          ]}
          value={side}
          onChange={setSide}
        />
      </FlowPage>
    );

  return (
    <FlowPage title="Vote" subtitle={`With your ${m.ticker}`}>
      <ConditionBanner />
      <p className="text-sm text-secondary">You have {formatTokenQty(votes, m)}, so {Math.floor(votes)} votes. Voting is free, and your {m.ticker} stays in your wallet.</p>
      <ul className="flex flex-col gap-2">
        {list.map((p) => {
          const done = mine(p);
          const body = (
            <>
              <span className="block text-xs text-muted">{p.ends}</span>
              <span className="mt-1 block font-display font-semibold">{p.title}</span>
              <span className="mt-1 block text-sm text-secondary">{p.about}</span>
              <Tally p={p} />
              {done && (
                <span className="mt-3 flex items-center gap-2 text-sm text-gain">
                  <CheckIcon size={16} strokeWidth={2.25} />
                  You {done.title.split(":")[0].toLowerCase()}
                </span>
              )}
            </>
          );
          return (
            <li key={p.id}>
              {done ? (
                <div className={`p-4 ${card}`}>{body}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(p);
                    setSide("For");
                  }}
                  className={`w-full p-4 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent ${card}`}
                >
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </FlowPage>
  );
}

function Tally({ p }: { p: Proposal }) {
  return (
    <span className="mt-3 block text-sm">
      <span aria-hidden className="block h-1.5 overflow-hidden rounded-full bg-raised">
        <span className="block h-full bg-accent" style={{ width: `${p.forPct}%` }} />
      </span>
      <span className="mt-1 flex justify-between text-muted">
        <span>{p.forPct}% for</span>
        <span>{100 - p.forPct}% against</span>
      </span>
    </span>
  );
}
