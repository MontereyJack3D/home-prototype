"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useAppStore, usePersona } from "@/lib/store";
import { usePortfolio, useFreshness, useSpendable, type Portfolio } from "@/lib/balanceService";
import { formatPrice, formatSignedUsd, formatUsd, pnlColor, inCurrency } from "@/lib/format";
import type { Perp } from "@/data/mock";
import { useSuggestions } from "@/lib/useSuggestions";
import { findSite } from "@/data/explore";
import { BottomSheet } from "@/components/BottomSheet";
import { ACTIONS, actionById, DEFAULT_SHORTCUTS, MOBILE_ONLY, type ActionId } from "@/lib/actions";
import { NotificationsSheet, useNotificationsSheet, useUnreadCount } from "@/components/home/NotificationsSheet";
import dynamic from "next/dynamic";

import { AccountSheet } from "@/components/home/AccountSheet";
import { MenuSheet } from "@/components/home/HeaderSheets";
import { Header } from "@/components/Header";
import { BalanceBlock, HIDDEN } from "@/components/BalanceBlock";
import { ConditionBanner, LoadError } from "@/components/ConditionNotice";
import { CONDITION_COPY, WORKS_OFFLINE } from "@/lib/condition";
import { SystemBanner } from "@/components/SystemBanner";
import { PendingPill } from "@/components/PendingPill";
import { ShortcutRow } from "@/components/ShortcutRow";
import { SectionHeader } from "@/components/SectionHeader";
import { PositionCard } from "@/components/PositionCard";
import { TokenList } from "@/components/home/TokenList";
import { SuggestionCard } from "@/components/SuggestionCard";
import { AllocationBar } from "@/components/AllocationBar";
import { BottomNav } from "@/components/BottomNav";
import { PullToRefresh } from "@/components/PullToRefresh";
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  LayersIcon,
  ReceiveIcon,
  SavingsIcon,
  StarIcon,
  SwapIcon,
  TargetIcon,
  type IconComponent,
} from "@/components/icons";
import { primaryCls, secondaryCls, useMoney } from "@/components/flow/kit";
import { MarginSheet } from "@/components/perps/PositionScreen";
import { markOf } from "@/lib/perps";
import { SkeletonRow } from "@/components/ui/Skeleton";

// The Before view is a demo comparison: loaded only when it is switched on (Demo controls preloads it).
const BeforeHome = dynamic(() => import("@/components/home/BeforeHome").then((m) => m.BeforeHome));
const BeforeNav = dynamic(() => import("@/components/home/BeforeHome").then((m) => m.BeforeNav));

/**
 * Home renders from userState. Every state shares the header, balance and nav;
 * what sits between them is chosen per state. Switching state is instant because
 * the balance service has every state cached after the first load.
 */
export function HomeScreen() {
  const userState = useAppStore((s) => s.userState);
  const day = usePersona((p) => p.day);
  const showBefore = useAppStore((s) => s.showBefore);
  const privacy = useAppStore((s) => s.privacyMode);
  const togglePrivacy = useAppStore((s) => s.togglePrivacy);
  const condition = useAppStore((s) => s.condition);
  const also = useAppStore((s) => s.settings.alsoShow);
  const { data, loading: fetching, refreshing, refresh } = usePortfolio();
  const loading = fetching || condition === "loading";
  const freshness = useFreshness(data?.loadedAt);
  const updatedLabel = CONDITION_COPY[condition]?.age ?? freshness;
  const unread = useUnreadCount(data);
  const notices = useNotificationsSheet(data);
  const [sheet, setSheet] = useState<"account" | "menu" | null>(null);

  const block = (
    <BalanceBlock
      totalUsd={loading || !data ? null : data.totals.totalUsd}
      changeUsd={data?.stated.todayChangeUsd}
      changePct={data?.stated.todayChangePct}
      updatedLabel={updatedLabel}
      privacy={privacy}
      onTogglePrivacy={togglePrivacy}
      refreshing={refreshing}
      showChange={userState !== "new" && !!data?.stated.todayChangeUsd}
      extra={
        data && (
          <>
            {also !== "none" && !showBefore && <p className="mt-1 text-sm text-secondary">{privacy ? HIDDEN : `About ${inCurrency(data.totals.totalUsd, also)}`}</p>}
            {userState === "trader" && (data.perps?.positions.length || data.predictions.length) ? (
              <p className="mt-1 text-sm text-secondary">
                Open P&amp;L{" "}
                <span className={privacy ? "text-muted" : pnlColor(data.totals.openPnlUsd)}>
                  {privacy ? HIDDEN : formatSignedUsd(data.totals.openPnlUsd)}
                </span>
              </p>
            ) : null}
          </>
        )
      }
    />
  );

  // One line for everything, wherever it is kept. Skipped when it would repeat the balance.
  const allAccounts = data && !showBefore && data.allUsd !== data.totals.totalUsd && (
    <button
      type="button"
      onClick={() => setSheet("account")}
      className="-mt-1 -mb-3 flex min-h-[44px] items-center gap-1 rounded-card text-sm text-secondary hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
    >
      {privacy ? HIDDEN : formatUsd(data.allUsd)} across all accounts
      <ChevronRightIcon size={14} className="text-muted" />
    </button>
  );

  const balance = (
    <div>
      {block}
      {allAccounts}
    </div>
  );

  return (
    <div className="flex min-h-full flex-col">
      <Header
        accountName={data?.accountName ?? null}
        searchHref={showBefore ? undefined : "/search"}
        unreadNotifications={unread}
        onNotificationsClick={notices.openSheet}
        onAccountClick={() => setSheet("account")}
        onMenuClick={() => setSheet("menu")}
      />
      <AccountSheet open={sheet === "account"} onClose={() => setSheet(null)} data={data} />
      <MenuSheet open={sheet === "menu"} onClose={() => setSheet(null)} />
      <NotificationsSheet open={notices.open} onClose={notices.close} freshIds={notices.freshIds} data={data} />

      <PullToRefresh onRefresh={refresh} refreshing={refreshing}>
        <main className="flex flex-1 flex-col gap-6 px-4 pt-2 pb-6">
          {condition === "error" ? (
            <LoadError what="your balance" showReceive />
          ) : loading || !data ? (
            <LoadingHome balance={balance} />
          ) : showBefore ? (
            <BeforeHome data={data} balance={balance} />
          ) : null}
          {!showBefore && data && !loading && condition !== "error" && <ConditionBanner />}
          {showBefore || !data || loading || condition === "error" ? null : data.fresh ? (
            <NewHome data={data} balance={balance} />
          ) : data.totals.totalUsd === 0 && data.tokens.length === 0 && data.collectibles.length === 0 ? (
            <EmptyAccountHome data={data} balance={balance} />
          ) : userState !== "trader" ? (
            <HolderHome data={data} balance={balance} />
          ) : (
            <TraderHome key={day} data={data} balance={balance} />
          )}
        </main>
      </PullToRefresh>

      <div className="flex-1" />
      {showBefore ? <BeforeNav /> : <BottomNav />}
    </div>
  );
}

// ---------- Shared ----------

type HomeProps = { data: Portfolio; balance: ReactNode };

function LoadingHome({ balance }: { balance: ReactNode }) {
  return (
    <>
      <div className="pt-2">{balance}</div>
      <section aria-busy="true" aria-label="Loading" className="space-y-2">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </section>
    </>
  );
}

function Pending() {
  const all = usePersona((p) => p.pending);
  const accountId = usePersona((p) => p.accountId);
  const pending = all.filter((x) => x.accountId === accountId);
  // The newest still moving, else the one that just confirmed.
  const top = pending.find((x) => x.status === "pending") ?? pending[0];
  if (!top) return null;
  const more = pending.filter((x) => x !== top && x.status === "pending").length;
  return (
    <div className="-mt-3 flex items-center gap-2">
      <PendingPill label={top.label} status={top.status} href={`/receipt?id=${top.id}`} />
      {more > 0 && (
        <Link href="/history" aria-label={`${more} more pending. See Activity`} className="flex min-h-[44px] shrink-0 items-center rounded-pill px-2 text-sm font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">
          +{more} more
        </Link>
      )}
    </div>
  );
}

function ExploreLink({ label }: { label: string }) {
  return (
    <Link
      href="/explore"
      className="flex min-h-[44px] items-center justify-center gap-1 rounded-card text-sm font-medium text-accent hover:underline"
    >
      {label}
      <ChevronRightIcon size={16} />
    </Link>
  );
}

// ---------- New ----------

const FIRST_MOVES: { href: string; title: string; body: string; Icon: IconComponent }[] = [
  {
    href: "/onboarding/save",
    title: "Save",
    body: "Hold digital dollars and earn on them",
    Icon: SavingsIcon,
  },
  {
    href: "/onboarding/trade",
    title: "Trade",
    body: "Buy and swap tokens like ETH",
    Icon: SwapIcon,
  },
  {
    href: "/onboarding/predict",
    title: "Predict",
    body: "Buy shares in real-world outcomes",
    Icon: TargetIcon,
  },
];

function NewHome({ data, balance }: HomeProps) {
  const checklist = data.checklist ?? [];
  const done = checklist.filter((c) => c.done).length;
  const pct = checklist.length ? Math.round((done / checklist.length) * 100) : 0;

  return (
    <>
      <div className="pt-2">{balance}</div>
      <SafetyAlerts data={data} />
      <Pending />

      <section aria-labelledby="ready-h" className="rounded-card border border-border bg-surface p-4">
        <h2 id="ready-h" className="font-display text-xl font-semibold">
          Your wallet is ready
        </h2>
        <p className="mt-1 text-sm text-secondary">
          Add funds with a card or bank, or move crypto in from another wallet.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Link
            href="/buy"
            className="flex min-h-[48px] items-center justify-center rounded-pill bg-accent px-4 font-semibold text-bg hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Add funds
          </Link>
          <Link
            href="/receive"
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-pill border border-border px-4 font-medium hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
          >
            <ReceiveIcon size={18} />
            Receive from another wallet
          </Link>
        </div>
      </section>

      <section aria-labelledby="setup-h">
        <div className="flex min-h-[44px] items-center justify-between">
          <h2 id="setup-h" className="font-display text-lg font-semibold">
            Get set up
          </h2>
          <span className="text-sm text-muted">
            {done} of {checklist.length} done
          </span>
        </div>
        <div
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="h-1.5 overflow-hidden rounded-full bg-raised"
        >
          <div className="h-full rounded-full bg-gain transition-[width]" style={{ width: `${pct}%` }} />
        </div>
        <ul className="mt-3 rounded-card border border-border bg-surface px-4 py-1">
          {checklist.map((c) => (
            <li key={c.id} className="flex min-h-[48px] items-center gap-3">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                  c.done ? "border-gain bg-gain/15 text-gain" : "border-border"
                }`}
              >
                {c.done && <CheckIcon size={14} strokeWidth={2.25} />}
              </span>
              <span className={c.done ? "text-muted line-through" : ""}>
                {c.label}
                <span className="sr-only">{c.done ? " (done)" : " (to do)"}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="first-h">
        <SectionHeader id="first-h" title="What do you want to do first?" />
        <ul className="grid gap-2">
          {FIRST_MOVES.map(({ href, title, body, Icon }) => (
            <li key={href}>
              <Link
                href={href}
                className="flex min-h-[64px] items-center gap-3 rounded-card border border-border bg-surface p-4 hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised text-accent">
                  <Icon size={18} />
                </span>
                <span className="flex-1">
                  <span className="block font-medium">{title}</span>
                  <span className="block text-sm text-muted">{body}</span>
                </span>
                <ChevronRightIcon size={16} className="text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <HomeSuggestion data={data} />
    </>
  );
}

/** A shortcut tap: count it, then open its screen. */
function useRunAction() {
  const router = useRouter();
  const recordUse = useAppStore((s) => s.recordUse);
  return (id: ActionId) => {
    recordUse(id);
    router.push(actionById(id).href);
  };
}

/** The pinned row. On the extension, anything that needs a phone gives its place to the next action. */
function useShortcuts(): ActionId[] {
  const row = useAppStore((s) => s.pinnedShortcuts[s.userState]);
  const extension = useAppStore((s) => s.device === "extension");
  if (!extension) return row;
  const spare = ACTIONS.map((a) => a.id).filter((id) => !row.includes(id) && !MOBILE_ONLY.includes(id));
  return row.map((id) => (MOBILE_ONLY.includes(id) ? spare.shift()! : id));
}

/** Offline, only Receive still works. */
function usePaused(shortcuts: ActionId[]) {
  const offline = useAppStore((s) => s.condition === "offline");
  return offline ? shortcuts.filter((id) => !WORKS_OFFLINE.includes(id)) : [];
}

// ---------- An account with nothing in it yet ----------

function EmptyAccountHome({ data, balance }: HomeProps) {
  const shortcuts = useShortcuts();
  const runShortcut = useRunAction();
  const paused = usePaused(shortcuts);
  return (
    <>
      <div className="pt-2">{balance}</div>
      <SafetyAlerts data={data} />
      <Pending />
      <ShortcutRow actions={shortcuts} paused={paused} onSelect={runShortcut} />
      <section className="rounded-card border border-border bg-surface p-4">
        <h2 className="font-display text-lg font-semibold">Nothing in {data.accountName} yet</h2>
        <p className="mt-1 text-sm text-secondary">Add funds, or move some in from another of your accounts.</p>
        <div className="mt-4 flex flex-col gap-2">
          <Link href="/buy" className={primaryCls}>
            Add funds
          </Link>
          <Link href="/receive" className={secondaryCls}>
            Show this account&apos;s address
          </Link>
        </div>
      </section>
      <Watchlist data={data} />
      <ExploreLink label="Find markets and earn in Explore" />
    </>
  );
}

// ---------- Holder ----------

function HolderHome({ data, balance }: HomeProps) {
  const navVersion = useAppStore((s) => s.navVersion);
  const privacy = useAppStore((s) => s.privacyMode);
  const shortcuts = useShortcuts();
  const runShortcut = useRunAction();
  const paused = usePaused(shortcuts);
  const money = (n: number) => (privacy ? HIDDEN : formatUsd(n));

  return (
    <>
      <div className="pt-2">{balance}</div>
      <SafetyAlerts data={data} />
      <Pending />

      <ShortcutRow actions={shortcuts} paused={paused} onSelect={runShortcut} caption={navVersion === "proposed" ? "Your 4 shortcuts · search for everything else" : "Your 4 shortcuts · everything else is in +"} />

      {/* Only worth a bar when the balance is split. A first purchase is one slice. */}
      {data.totals.predictionsUsd > 0 && data.totals.tokensUsd > 0 && (
        <AllocationBar
          privacy={privacy}
          slices={[
            { label: "Predictions", valueUsd: data.totals.predictionsUsd, color: "var(--color-accent)" },
            { label: "Tokens", valueUsd: data.totals.tokensUsd, color: "var(--color-gain)" },
            ...(data.totals.perpsUsd > 0 ? [{ label: "Perps", valueUsd: data.totals.perpsUsd, color: "var(--color-warning)" }] : []),
          ]}
        />
      )}

      {!!data.perps?.positions.length && (
        <section aria-labelledby="perps-h" className="space-y-2">
          <SectionHeader id="perps-h" title="Perps" value={money(data.totals.perpsUsd)} />
          {data.perps.positions.map((p) => (
            <PositionCard key={p.id} variant="perp" position={p} markPrice={markOf(p.asset)} privacy={privacy} to={`/position?id=${p.id}`} />
          ))}
        </section>
      )}

      {data.predictions.length > 0 && (
        <section aria-labelledby="pred-h" className="space-y-2">
          <SectionHeader id="pred-h" title="Predictions" value={money(data.totals.predictionsUsd)} />
          {data.predictions.map((p) => (
            <PositionCard key={p.id} variant="prediction" position={p} privacy={privacy} to={`/market?id=${p.marketId}`} />
          ))}
        </section>
      )}

      {data.tokens.length > 0 && (
        <section aria-labelledby="tokens-h">
          <SectionHeader id="tokens-h" title="Tokens" value={money(data.totals.tokensUsd)} />
          <TokenList tokens={data.tokens} privacy={privacy} />
        </section>
      )}

      <Collectibles data={data} />
      <Watchlist data={data} />

      {/* Just finished onboarding: confirm setup is complete, once, in one line. */}
      {data.checklist?.every((c) => c.done) && data.transactions.length <= 1 && (
        <p className="flex min-h-[44px] items-center gap-2 rounded-card border border-gain/30 bg-gain/10 px-4 text-sm">
          <CheckIcon size={16} strokeWidth={2.25} className="text-gain" />
          Setup complete · {data.checklist.length} of {data.checklist.length} done
        </p>
      )}

      <HomeSuggestion data={data} />

      <ExploreLink label="Find markets, perps and earn in Explore" />
    </>
  );
}

/**
 * Safety slot, right under the balance so it is above the fold. Shows the top
 * safety alert; any others are one tap away so holdings stay on screen.
 */
function SafetyAlerts({ data }: { data: Portfolio }) {
  const router = useRouter();
  const { safety } = useSuggestions(data);
  const [showAll, setShowAll] = useState(false);
  if (safety.length === 0) return null;
  const shown = showAll ? safety : safety.slice(0, 1);
  const more = safety.length - 1;
  return (
    <section aria-label="Safety alerts" className="space-y-2">
      {shown.map((s) => (
        <SuggestionCard key={s.id} suggestion={s} onReview={() => router.push(s.href, { scroll: false })} />
      ))}
      {more > 0 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="flex min-h-[44px] w-full items-center justify-center gap-1 rounded-card text-sm font-medium text-loss hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
        >
          {showAll ? "Show fewer safety alerts" : `${more} more safety ${more === 1 ? "alert" : "alerts"}`}
          <ChevronDownIcon size={16} className={`transition-transform ${showAll ? "rotate-180" : ""}`} />
        </button>
      )}
    </section>
  );
}

/** Growth slot: one card, the top growth rule (see lib/suggestions.ts). Below holdings. */
function HomeSuggestion({ data }: { data: Portfolio }) {
  const router = useRouter();
  const { growth } = useSuggestions(data);
  const dismissSuggestion = useAppStore((s) => s.dismissSuggestion);
  if (!growth) return null;
  return (
    <SuggestionCard
      key={growth.id}
      suggestion={growth}
      onReview={() => router.push(growth.href, { scroll: false })}
      onNotNow={() => dismissSuggestion(growth.type)}
    />
  );
}

// ---------- Trader ----------

function TraderHome({ data, balance }: HomeProps) {
  const navVersion = useAppStore((s) => s.navVersion);
  const privacy = useAppStore((s) => s.privacyMode);
  const shortcuts = useShortcuts();
  const runShortcut = useRunAction();
  const paused = usePaused(shortcuts);
  const incident = data.incident;
  const closedIncident = useAppStore((s) => s.closedIncident);
  const closeIncident = useAppStore((s) => s.closeIncident);
  const [marginFor, setMarginFor] = useState<Perp | null>(null);
  const spend = useSpendable();
  const money = (n: number) => (privacy ? HIDDEN : formatUsd(n));
  const positionsUsd = data.totals.perpsUsd + data.totals.predictionsUsd;

  return (
    <>
      {incident && incident.message !== closedIncident && (
        <SystemBanner variant={incident.severity} message={incident.message} onClose={() => closeIncident(incident.message)} />
      )}
      <div className="pt-2">{balance}</div>
      <SafetyAlerts data={data} />
      <Pending />

      <ShortcutRow actions={shortcuts} paused={paused} onSelect={runShortcut} caption={`${shortcuts.join() === DEFAULT_SHORTCUTS.trader.join() ? "Picked for how you trade" : "Your 4 shortcuts"} · change them in ${navVersion === "proposed" ? "search" : "+"}`} />

      {(!!data.perps || data.predictions.length > 0) && <section aria-labelledby="open-h" className="space-y-2">
        <SectionHeader id="open-h" title="Open positions" value={money(positionsUsd)} />
        {data.perps?.positions.map((p) => (
          <PositionCard
            key={p.id}
            variant="perp"
            position={p}
            markPrice={markOf(p.asset)}
            privacy={privacy}
            to={`/position?id=${p.id}`}
            action={p.nearLiquidation ? { label: "Add margin", onClick: () => setMarginFor(p) } : undefined}
          />
        ))}
        {data.perps && data.perps.positions.length === 0 && <PerpsAccountRow usd={data.perps.cashUsd} />}
        {data.predictions.map((p) => (
          <PositionCard key={p.id} variant="prediction" position={p} privacy={privacy} to={`/market?id=${p.marketId}`} />
        ))}
      </section>}

      {data.tokens.length > 0 && <section aria-labelledby="tokens-h">
        <SectionHeader id="tokens-h" title="Tokens" value={money(data.totals.tokensUsd)} />
        <TokenList tokens={data.tokens} privacy={privacy} />
      </section>}

      <Collectibles data={data} />
      <Watchlist data={data} />

      <HomeSuggestion data={data} />

      <ExploreLink label="Find markets, traders and earn in Explore" />

      {marginFor && spend && <MarginSheet p={marginFor} spend={spend} onClose={() => setMarginFor(null)} />}
    </>
  );
}

/** Free margin still counts in the total, so it keeps a place on Home when nothing is open. */
function PerpsAccountRow({ usd }: { usd: number }) {
  const money = useMoney();
  return (
    <Link href="/position" className="flex min-h-[64px] items-center gap-3 rounded-card border border-border bg-surface px-4 hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
      <span className="flex-1">
        <span className="block font-medium">Perps account</span>
        <span className="block text-sm text-muted">Nothing open. Free to use or take out</span>
      </span>
      <span className="font-display">{money(usd)}</span>
      <ChevronRightIcon size={16} className="text-muted" />
    </Link>
  );
}

function Watchlist({ data }: { data: Portfolio }) {
  if (data.watchlist.length === 0) return null;
  return (
    <section aria-labelledby="watch-h">
      <div className="flex min-h-[44px] items-center gap-2">
        <StarIcon size={16} className="fill-warning text-warning" />
        <h2 id="watch-h" className="font-display text-lg font-semibold">
          Watchlist
        </h2>
      </div>
      <ul className="divide-y divide-border rounded-card border border-border bg-surface px-4">
        {data.watchlist.map((w) => (
          <li key={w.ticker}>
            <Link href={`/token/${w.ticker.toLowerCase()}`} className="flex min-h-[52px] items-center justify-between rounded-card focus-visible:outline-2 focus-visible:outline-accent">
              <span className="font-medium">{w.ticker}</span>
              <span className="text-right">
                <span className="block font-display">{formatPrice(w.priceUsd)}</span>
                <span className={`block text-xs ${pnlColor(w.changePct)}`}>
                  {w.changePct > 0 ? "+" : ""}
                  {w.changePct.toFixed(2)}% today
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Only when there are some. Tapping one says what it is and where it came from. */
function Collectibles({ data }: { data: Portfolio }) {
  const patch = useAppStore((s) => s.patch);
  const [open, setOpen] = useState<Portfolio["collectibles"][number] | null>(null);
  if (data.collectibles.length === 0) return null;
  const site = open && findSite(open.from);
  return (
    <section aria-labelledby="nft-h">
      <SectionHeader id="nft-h" title="Collectibles" />
      <ul className="divide-y divide-border rounded-card border border-border bg-surface px-4">
        {data.collectibles.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => setOpen(c)} className="flex min-h-[64px] w-full items-center gap-3 rounded-card py-2 text-left focus-visible:outline-2 focus-visible:outline-accent">
              <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-accent/40 to-gain/30">
                <LayersIcon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{c.name}</span>
                <span className={`block text-sm ${c.unverified ? "text-warning" : "text-muted"}`}>{c.unverified ? "Unverified, likely a scam" : c.from}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <BottomSheet open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""} inPhoneFrame>
        {open && (
          <div className="space-y-4">
            <div aria-hidden className="flex h-40 items-center justify-center rounded-card bg-gradient-to-br from-accent/40 to-gain/30">
              <LayersIcon size={40} />
            </div>
            <p className="text-sm text-secondary">
              {open.unverified
                ? "We can't tell who made this. Don't open links in its name, and don't approve anything for it."
                : `From ${open.from}. It isn't counted in your balance, because its price is only known when someone buys it.`}
            </p>
            {site && (
              <Link href={`/site?id=${site.id}`} className={primaryCls}>
                Open {site.name}
              </Link>
            )}
            <button
              type="button"
              className={secondaryCls}
              onClick={() => {
                patch((p) => ({ hiddenTokens: [...p.hiddenTokens, open.id] }));
                setOpen(null);
              }}
            >
              Hide it
            </button>
            <p className="text-center text-sm text-muted">Bring it back in Security, under Tokens to review.</p>
          </div>
        )}
      </BottomSheet>
    </section>
  );
}
