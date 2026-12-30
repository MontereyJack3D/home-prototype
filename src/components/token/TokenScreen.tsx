"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Token, Transaction, UserState } from "@/data/mock";
import { usePortfolio, type Portfolio } from "@/lib/balanceService";
import { useAppStore, usePersona } from "@/lib/store";
import { formatPrice, formatUsd, pnlColor } from "@/lib/format";
import {
  compactNumber,
  compactUsd,
  formatTokenQty,
  marketBySymbol,
  RANGE_LABEL,
  type MarketInfo,
  type Range,
} from "@/lib/market";
import { ideasFor } from "@/data/explore";
import { BottomSheet } from "@/components/BottomSheet";
import { EmptyState } from "@/components/flow/kit";
import { RowLink } from "@/components/settings/parts";
import { spendable } from "@/lib/ledger";
import { LENT, STAKED } from "@/lib/networks";
import { maxSendable, networkAmounts, totalQty, unitPrice } from "@/lib/sendRoute";
import { dayLabel } from "@/lib/timeline";
import { shares } from "@/components/AllocationBar";
import { HIDDEN } from "@/components/BalanceBlock";
import { TokenAvatar } from "@/components/TokenRow";
import { BackHeader } from "@/components/ui/BackHeader";
import { Skeleton, SkeletonRow } from "@/components/ui/Skeleton";
import { PriceChart } from "@/components/token/PriceChart";
import {
  GlobeIcon,
  MoreIcon,
  ReceiveIcon,
  SavingsIcon,
  SendIcon,
  StarIcon,
  SwapIcon,
  TrendDownIcon,
  TrendUpIcon,
  type IconComponent,
} from "@/components/icons";

// ---------- Context-sensitive actions ----------

type TileId = "long" | "short" | "swap" | "send" | "receive" | "money" | "more";

const TILE: Record<TileId, { label: string; Icon: IconComponent }> = {
  long: { label: "Long", Icon: TrendUpIcon },
  short: { label: "Short", Icon: TrendDownIcon },
  swap: { label: "Swap", Icon: SwapIcon },
  send: { label: "Send", Icon: SendIcon },
  receive: { label: "Receive", Icon: ReceiveIcon },
  money: { label: "Earn", Icon: SavingsIcon },
  more: { label: "More", Icon: MoreIcon },
};

/**
 * The action tiles under the chart, picked for this person and this token.
 * Buy is never a tile: it is the main button in the footer, for everyone.
 * Sell sits next to it only when there is something to sell.
 */
export function pickTiles(state: UserState, held: boolean, funded: boolean, m: MarketInfo): TileId[] {
  // Real-world assets are bought from their own page, which asks who can buy them first.
  if (!funded || (m.rwa && !held)) return ["receive", "more"];
  if (state === "trader" && m.perps) return held ? ["long", "short", "swap", "send"] : ["long", "short", "swap", "receive"];
  if (m.stable) return held ? ["send", "money", "swap", "receive"] : ["receive", "money", "swap"];
  return held ? ["swap", "send", "receive", "more"] : ["swap", "receive", "more"];
}

/** Where each tile goes, with this token already filled in. */
function tileHref(id: Exclude<TileId, "more">, m: MarketInfo, held: boolean): string {
  switch (id) {
    case "long":
    case "short":
      return `/explore?room=trade&kind=perps&open=${m.symbol}&side=${id}`;
    case "swap":
      return held ? `/swap?from=${m.symbol}` : `/swap?to=${m.symbol}`;
    case "send":
      return `/send?token=${m.symbol}`;
    case "receive":
      return `/receive?token=${m.symbol}`;
    case "money":
      return `/money/add?token=${m.symbol}`;
  }
}

/** Everything else this token can do. Leverage is never offered to someone new. What needs some of it only shows to someone who has some. */
function moreFor(m: MarketInfo, held: boolean, isNew: boolean): { href: string; label: string; hint: string }[] {
  const s = m.symbol;
  if (!held)
    return [
      { href: `/buy?token=${s}`, label: `Buy ${m.ticker}`, hint: "Card, bank or Apple Pay" },
      ...(m.perps && !isNew ? [{ href: `/explore?room=trade&kind=perps&open=${s}`, label: "Trade it with leverage", hint: "You can lose all you put in" }] : []),
      { href: m.rwa ? "/explore?room=trade&kind=rwa" : "/explore?room=trade", label: "Compare with others", hint: "Prices and today's change" },
      { href: "/help?see=fees", label: "What it costs to buy", hint: "Fees, in under a minute" },
    ];
  return [
    // Swap and Send are already tiles.
    ...ideasFor(s).filter((i) => i.kind !== "swap" && i.kind !== "send").map((i) => ({ href: i.href, label: i.title, hint: i.know })),
    { href: `/sell?token=${s}`, label: "Sell for cash", hint: "To a bank or card" },
    ...(m.networks.length > 1 ? [{ href: `/swap?mode=bridge&from=${s}`, label: "Move to another network", hint: "This is a bridge, so a small fee applies" }] : []),
    ...(m.perps && !isNew ? [{ href: `/explore?room=trade&kind=perps&open=${s}`, label: "Trade it with leverage", hint: "You can lose all you put in" }] : []),
    { href: `/history?q=${encodeURIComponent(m.ticker)}`, label: `All ${m.ticker} activity`, hint: "Every transaction with it" },
  ];
}

/** Tokens without a per-network breakdown are on their default network. */
function withNetworks(t: Token, m: MarketInfo): Token {
  if (t.networks?.length) return t;
  const qty = t.valueUsd / m.priceUsd;
  return { ...t, networks: [{ network: m.networks[0], valueUsd: t.valueUsd, amount: qty.toFixed(m.priceUsd >= 1000 ? 5 : 2) }] };
}

const mentions = (tx: Transaction, ticker: string) =>
  new RegExp(`\\b${ticker}\\b`, "i").test(`${tx.title} ${tx.detail}`);

// ---------- Screen ----------

export function TokenScreen({ symbol }: { symbol: string }) {
  const m = marketBySymbol(symbol);
  const { data, loading } = usePortfolio();
  const router = useRouter();
  const privacy = useAppStore((s) => s.privacyMode);
  const [range, setRange] = useState<Range>("1D");
  const [more, setMore] = useState(false);
  const [scrub, setScrub] = useState<{ price: number; label: string } | null>(null);
  const watching = usePersona((p) => p.watch.includes(symbol));
  const patch = useAppStore((s) => s.patch);

  if (!m) {
    return (
      <>
        <BackHeader title={symbol.toUpperCase()} />
        <main className="px-4 py-6">
          <EmptyState title="We don't know this token" body="It isn't in the sample data. If someone sent you its address, you can check it in Import." action={{ label: "See tokens", href: "/explore?room=trade&kind=crypto" }} />
        </main>
      </>
    );
  }

  const token = data?.tokens.find((t) => t.symbol === symbol);
  // Digital dollars live in the Money account, which has its own actions.
  const held = !!token && !token.inMoney;
  const money = (n: number) => (privacy ? HIDDEN : formatUsd(n));
  const pct = m.changePct[range];
  const changeUsd = m.priceUsd - m.priceUsd / (1 + pct / 100);
  const sign = pct > 0 ? "+" : pct < 0 ? "-" : "";

  const tiles = data ? pickTiles(data.userState, held, data.totals.totalUsd > 0, m) : [];

  const run = (id: TileId) => (id === "more" ? setMore(true) : router.push(tileHref(id, m, held)));

  return (
    <div className="flex min-h-full flex-col">
      <BackHeader
        title={
          <span className="flex items-center gap-2">
            <TokenAvatar symbol={m.symbol} ticker={m.ticker} size={28} />
            {m.name}
          </span>
        }
        right={
          <button
            type="button"
            onClick={() => patch((p) => ({ watch: watching ? p.watch.filter((x) => x !== symbol) : [...p.watch, symbol] }))}
            aria-pressed={watching}
            aria-label={watching ? `Remove ${m.ticker} from watchlist` : `Add ${m.ticker} to watchlist`}
            className="flex h-[44px] w-[44px] items-center justify-center rounded-full text-secondary hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
          >
            <StarIcon size={20} className={watching ? "fill-current text-warning" : ""} />
          </button>
        }
      />

      <BottomSheet open={more} onClose={() => setMore(false)} title={`More with ${m.ticker}`} inPhoneFrame>
        <ul className="-mx-2">
          {moreFor(m, held, data?.firstSession ?? true).map((x) => (
            <li key={x.href}>
              <RowLink {...x} onClick={() => setMore(false)} />
            </li>
          ))}
        </ul>
      </BottomSheet>

      <main className="flex flex-1 flex-col gap-6 px-4 pb-6">
        <section aria-label="Price">
          <p className="text-sm text-muted">{m.ticker}</p>
          <p className="font-display text-4xl font-semibold tracking-tight tabular-nums">
            {formatUsd(scrub?.price ?? m.priceUsd)}
          </p>
          <p aria-live="polite" className="mt-1 text-sm">
            {scrub ? (
              <span className="text-muted">{scrub.label}</span>
            ) : m.stable ? (
              <span className="text-muted">Aims to stay worth $1.00</span>
            ) : (
              <>
                <span className={m.stable ? "text-muted" : pnlColor(pct)}>
                  {sign}
                  {formatPrice(Math.abs(changeUsd))} ({sign}
                  {Math.abs(pct).toFixed(2)}%)
                </span>{" "}
                <span className="text-muted">{RANGE_LABEL[range]}</span>
              </>
            )}
          </p>
        </section>

        <PriceChart market={m} range={range} onRange={setRange} onScrub={setScrub} />

        {!data ? (
          <Skeleton className="h-[76px] w-full" />
        ) : (
          <div>
            <nav aria-label={`${m.ticker} actions`} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}>
              {tiles.map((id) => {
                const { label, Icon } = TILE[id];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => run(id)}
                    className="flex min-h-[72px] flex-col items-center justify-center gap-2 rounded-card border border-border bg-surface text-sm font-medium hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <Icon size={20} />
                    {label}
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {loading ? (
          <div className="space-y-2" aria-busy="true">
            <SkeletonRow />
            <SkeletonRow />
          </div>
        ) : (
          token && <YourBalance token={withNetworks(token, m)} m={m} money={money} privacy={privacy} />
        )}

        {data && <Activity data={data} m={m} privacy={privacy} />}

        <section aria-labelledby="about-h">
          <h2 id="about-h" className="font-display text-lg font-semibold">
            About {m.name}
          </h2>
          <p className="mt-1 text-sm text-secondary">{m.about}</p>
          {m.rwa && (
            <dl className="mt-3 divide-y divide-border rounded-card border border-border px-4 text-sm">
              {[
                ["What it follows", m.rwa.follows],
                ["When the price moves", m.rwa.hours],
                ["Who might not be allowed to buy it", m.rwa.notFor],
              ].map(([k, v]) => (
                <div key={k} className="py-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="mt-1">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <dl className="mt-3 divide-y divide-border rounded-card border border-border px-4 text-sm">
            {[
              ["Market cap", compactUsd(m.marketCapUsd)],
              ["Volume, 24 hours", compactUsd(m.volume24hUsd)],
              ["Circulating supply", `${compactNumber(m.supply)} ${m.ticker}`],
              ["All-time high", formatPrice(m.athUsd)],
              ["Networks", m.networks.join(", ")],
            ].map(([k, v]) => (
              <div key={k} className="flex min-h-[44px] items-center justify-between gap-4 py-2">
                <dt className="text-muted">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-muted">Sample market data for this prototype.</p>
        </section>
      </main>

      <Footer m={m} token={held ? token : undefined} loading={loading} money={money} />

    </div>
  );
}

// ---------- Your balance ----------

function YourBalance({
  token,
  m,
  money,
  privacy,
}: {
  token: Token;
  m: MarketInfo;
  money: (n: number) => string;
  privacy: boolean;
}) {
  const nets = networkAmounts(token);
  const multi = nets.length > 1;
  // Staked or lent tokens count here, but can't be sent.
  const free = spendable(token);
  const freeNets = networkAmounts(free);
  const pct = shares(nets.map((n) => n.valueUsd));
  const largest = [...freeNets].sort((a, b) => b.qty - a.qty)[0];
  const spendableUsd = largest ? maxSendable(free, largest.network) * unitPrice(free) : 0;

  return (
    <section aria-labelledby="bal-h" className="space-y-3">
      <h2 id="bal-h" className="font-display text-lg font-semibold">
        Your balance
      </h2>
      <div className="rounded-card border border-border bg-surface">
        <div className="flex items-center gap-3 p-4">
          <TokenAvatar symbol={m.symbol} ticker={m.ticker} grouped={multi} />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{m.name}</span>
            <span className="block text-sm text-muted">
              {privacy ? HIDDEN : formatTokenQty(totalQty(token), m)}
              {multi && ` · ${nets.length} networks`}
            </span>
          </span>
          <span className="text-right">
            <span className="block font-display font-semibold">{money(token.valueUsd)}</span>
            {!m.stable && <span className={`block text-sm ${pnlColor(m.changePct["1D"])}`}>{m.changePct["1D"] > 0 ? "+" : ""}{m.changePct["1D"].toFixed(2)}% today</span>}
          </span>
        </div>
        {(multi || freeNets.length < nets.length) && (
          <ul aria-label="By network" className="border-t border-border px-4">
            {nets.map((n, i) => (
              <li key={n.network} className="py-3">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span>
                    <span className="block font-medium">{n.network}</span>
                    <span className="block text-muted">{privacy ? HIDDEN : `${n.amount} ${m.ticker}`}</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-display">{money(n.valueUsd)}</span>
                    <span className="block text-muted">{pct[i]}%</span>
                  </span>
                </div>
                <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-border">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${pct[i]}%` }} />
                </div>
                {(n.network === STAKED || n.network === LENT) && (
                  <Link href={`/${n.network === STAKED ? "stake" : "lend"}?token=${m.symbol}&out=1`} className="flex min-h-[44px] items-center text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
                    {n.network === STAKED ? "Unstake" : "Take it back"}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      {freeNets.length > 1 && (
        <p className="flex gap-3 rounded-card border border-accent/30 bg-accent/10 p-3 text-sm">
          <GlobeIcon size={18} className="mt-1 shrink-0 text-accent" />
          <span>
            <span className="font-semibold">Spendable anywhere:</span> send or swap up to {money(spendableUsd)} on any
            of these networks. The wallet bridges the rest for you in the same step.
          </span>
        </p>
      )}
    </section>
  );
}

// ---------- Activity ----------

function Activity({ data, m, privacy }: { data: Portfolio; m: MarketInfo; privacy: boolean }) {
  const txs = data.transactions.filter((t) => t.symbol === m.symbol || mentions(t, m.ticker)).slice(0, 4);
  if (txs.length === 0) return null;
  const now = Math.max(data.loadedAt, txs[0].at);
  return (
    <section aria-labelledby="act-h">
      <div className="flex min-h-[44px] items-center justify-between">
        <h2 id="act-h" className="font-display text-lg font-semibold">
          {m.ticker} activity
        </h2>
        <Link href="/history" className="flex min-h-[44px] items-center text-sm font-medium text-accent">
          All history
        </Link>
      </div>
      <ul className="divide-y divide-border rounded-card border border-border px-4">
        {txs.map((t) => {
          const sign = t.direction === "in" ? "+" : t.direction === "out" ? "-" : "";
          return (
            <li key={t.id}>
              <Link href={`/receipt?id=${encodeURIComponent(t.id)}`} className="flex min-h-[56px] items-center gap-3 rounded-card py-2 focus-visible:outline-2 focus-visible:outline-accent">
              <span className="min-w-0 flex-1">
                <span className={`block truncate font-medium ${t.failed || t.canceled ? "text-muted line-through" : ""}`}>{t.title}</span>
                <span className="block text-sm text-muted">
                  {dayLabel(t.at, now)} · {t.detail}
                </span>
              </span>
              <span className={`font-display ${t.direction === "in" ? "text-gain" : ""}`}>
                {privacy ? HIDDEN : `${sign}${formatUsd(t.amountUsd)}`}
              </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------- Footer ----------

function Footer({
  m,
  token,
  loading,
  money,
}: {
  m: MarketInfo;
  token?: Token;
  loading: boolean;
  money: (n: number) => string;
}) {
  const buy = (
    <Link
      href={`/buy?token=${m.symbol}`}
      className="flex min-h-[48px] flex-1 items-center justify-center rounded-pill bg-accent px-4 font-semibold text-bg hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      Buy {m.ticker}
    </Link>
  );
  return (
    <div className="sticky bottom-0 z-10 border-t border-border bg-bg px-4 pt-3 pb-[max(env(safe-area-inset-bottom),12px)]">
      {loading ? (
        <Skeleton className="h-[48px] w-full" />
      ) : token ? (
        <>
          <p className="mb-2 flex items-center justify-between text-sm">
            <span className="text-secondary">Your position</span>
            <span className="font-display font-semibold">{money(token.valueUsd)}</span>
          </p>
          <div className="flex gap-2">
            <Link
              href={`/sell?token=${m.symbol}`}
              className="flex min-h-[48px] flex-1 items-center justify-center rounded-pill border border-border px-4 font-semibold hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
            >
              Sell
            </Link>
            {buy}
          </div>
        </>
      ) : (
        <>
          {buy}
          <p className="mt-2 text-center text-xs text-muted">Card, bank or Apple Pay. You see the fee before you pay.</p>
        </>
      )}
    </div>
  );
}
