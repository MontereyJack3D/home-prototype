"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { TxDetails, TxKind } from "@/data/mock";
import { siteById } from "@/data/explore";
import { usePortfolio, type Portfolio } from "@/lib/balanceService";
import { marketBySymbol } from "@/lib/market";
import { useAppStore, usePersona } from "@/lib/store";
import { groupByDay, timeOf } from "@/lib/timeline";
import { ConditionBanner, LoadError } from "@/components/ConditionNotice";
import { Chips } from "@/components/explore/parts";
import { EmptyState, SearchField } from "@/components/flow/kit";
import { PendingPill } from "@/components/PendingPill";
import { SiteList } from "@/components/sites/SiteList";
import { SkeletonRow } from "@/components/ui/Skeleton";
import { TxRow } from "@/components/history/TxRow";

type Filter = "all" | "sent" | "received" | "trades" | "predictions" | "sites";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "sent", label: "Sent" },
  { id: "received", label: "Received" },
  { id: "trades", label: "Trades" },
  { id: "predictions", label: "Predictions" },
  { id: "sites", label: "Sites" },
];

/** Which filter each kind of transaction sits under. Everything is under All. */
const KINDS: Record<Exclude<Filter, "all">, TxKind[]> = {
  sent: ["send"],
  received: ["receive"],
  trades: ["buy", "sell", "swap", "bridge", "perp", "deposit", "money"],
  predictions: ["predict", "payout"],
  sites: ["site", "stake", "vote", "collect"],
};

const words = (t: TxDetails) => [t.title, t.detail, t.who, t.symbol && marketBySymbol(t.symbol)?.name, t.symbol, t.siteId && siteById(t.siteId)?.name, t.gave?.label, t.got?.label, ...(t.networks ?? [])].filter(Boolean).join(" ").toLowerCase();

/** Every transaction, newest first, grouped by day. Anything in flight sits on top. ?view=sites opens Sites, ?q= fills in the search. */
export function HistoryList() {
  const params = useSearchParams();
  const condition = useAppStore((s) => s.condition);
  const { data } = usePortfolio();

  if (condition === "error") return <LoadError what="your activity" />;
  if (!data || condition === "loading") {
    return (
      <div aria-busy="true" aria-label="Loading" className="space-y-2">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4">
      <ConditionBanner />
      <Activity key={params.toString()} data={data} startFilter={params.get("view") === "sites" ? "sites" : "all"} startQuery={params.get("q") ?? ""} />
    </div>
  );
}

function Activity({ data, startFilter, startQuery }: { data: Portfolio; startFilter: Filter; startQuery: string }) {
  const [filter, setFilter] = useState<Filter>(startFilter);
  const [q, setQ] = useState(startQuery);
  const [said, setSaid] = useState("");
  const pending = usePersona((p) => p.pending);
  const sites = usePersona((p) => p.sites);

  const find = q.trim().toLowerCase();
  const shows = (t: TxDetails) => (filter === "all" || KINDS[filter].includes(t.kind)) && (!find || words(t).includes(find));
  const inFlight = pending.filter((x) => x.accountId === data.accountId && x.status === "pending");
  const nothingEver = data.transactions.length === 0 && inFlight.length === 0 && sites.length === 0;
  if (nothingEver) return <EmptyState title="No transactions yet" body="When you add funds or make a move, it shows here." action={{ label: "Add funds", href: "/buy" }} />;

  const flying = inFlight.filter((x) => shows(x.tx));
  const rows = data.transactions.filter(shows);
  const now = Math.max(data.loadedAt, data.transactions[0]?.at ?? 0);
  const groups = groupByDay(rows, (r) => r.at, now);
  const onSites = filter === "sites";
  const used = onSites ? sites.filter((s) => !find || `${siteById(s.siteId)?.name ?? ""} ${s.spender ?? ""} ${s.access}`.toLowerCase().includes(find)) : [];

  return (
    <>
      <SearchField value={q} onChange={setQ} label="Search activity" placeholder="Search by token, person or site" />
      <Chips label="Show" options={FILTERS} value={filter} onChange={setFilter} />

      {onSites && (
        <section aria-labelledby="h-sites">
          <h2 id="h-sites" className="text-sm font-medium text-secondary">
            Sites you&apos;ve used
          </h2>
          {used.length > 0 ? <SiteList sites={used} onRemoved={setSaid} /> : <p className="mt-2 text-sm text-secondary">{find ? "No site matches." : "No site has any access to your wallet."}</p>}
          <p role="status" className={said ? "mt-2 text-sm text-secondary" : "sr-only"}>
            {said}
          </p>
        </section>
      )}

      {flying.length > 0 && (
        <section aria-labelledby="h-pending">
          <h2 id="h-pending" className="mb-2 text-sm font-medium text-secondary">
            Pending
          </h2>
          <ul className="space-y-2">
            {flying.map((x) => (
              <li key={x.id} className="flex items-center gap-2">
                <PendingPill label={x.label} status={x.status} href={`/receipt?id=${x.id}`} />
                <Link href={`/receipt?id=${x.id}`} aria-label={`Change: ${x.label}. Speed up or cancel`} className="flex min-h-[44px] shrink-0 items-center px-1 text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
                  Change
                </Link>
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

      {rows.length + flying.length === 0 && !onSites && (
        <div className="py-6 text-center">
          <p className="text-sm text-secondary">{find ? `Nothing matches “${q.trim()}”.` : "Nothing here yet."}</p>
          <button
            type="button"
            onClick={() => {
              setQ("");
              setFilter("all");
            }}
            className="mt-1 min-h-[44px] px-3 text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent"
          >
            Show everything
          </button>
        </div>
      )}
    </>
  );
}
