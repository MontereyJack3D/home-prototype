"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { usePortfolio } from "@/lib/balanceService";
import { ActionList } from "@/components/actions/ActionList";
import { ConditionBanner } from "@/components/ConditionNotice";
import { HIDDEN } from "@/components/BalanceBlock";
import { TokenAvatar } from "@/components/TokenRow";
import { CheckIcon, ChevronRightIcon, TargetIcon, UsersIcon, WalletIcon } from "@/components/icons";
import { SkeletonRow } from "@/components/ui/Skeleton";
import { LOOKALIKE, PREDICTIONS, SITES, TRADERS } from "@/data/explore";
import { actionById, ACTIONS, MOBILE_ONLY, type ActionId } from "@/lib/actions";
import { formatPrice, formatUsd } from "@/lib/format";
import { MARKET, RWA_MARKET } from "@/lib/market";
import { useAppStore } from "@/lib/store";
import { PLACES } from "@/lib/places";
import { card } from "@/components/explore/parts";
import { SiteMark } from "@/components/sites/SiteList";

/** Enter opens the result with exactly that name, or else the top one. Looks only inside the search it was pressed in. */
export function openTopResult(from: Element, query: string) {
  const all = [...(from.closest("[data-search]")?.querySelectorAll<HTMLElement>("[data-result]") ?? [])];
  const name = query.trim().toLowerCase();
  (all.find((x) => x.dataset.result === name) ?? all[0])?.click();
}

/**
 * One search for everything, in a fixed order: actions, what I own, places, then the market.
 * Actions have a solid icon that no token can have, so a token named "Send" can't pass for one.
 * With nothing typed it is the full list of actions, each with Pin.
 */
export function SearchResults({
  query,
  onTry,
  onLeave,
  replace = false,
}: {
  query: string;
  /** Current bar only: its + menu already lists every action, so its search opens on a few ideas instead. */
  onTry?: (q: string) => void;
  /** Called when a result is picked, for a search that stays on the same screen. */
  onLeave?: () => void;
  /** In a sheet, a result takes the sheet's place, so Back returns to the tab. */
  replace?: boolean;
}) {
  const router = useRouter();
  const { data: portfolio } = usePortfolio();
  const condition = useAppStore((s) => s.condition);
  const extension = useAppStore((s) => s.device === "extension");
  const proposed = useAppStore((s) => s.navVersion === "proposed");
  const privacy = useAppStore((s) => s.privacyMode);
  const recordUse = useAppStore((s) => s.recordUse);
  const patch = useAppStore((s) => s.patch);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const has = (...parts: string[]) => {
    const hay = parts.join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  };
  const allowed = ACTIONS.filter((a) => !(extension && MOBILE_ONLY.includes(a.id)));
  const go = (href: string) => {
    onLeave?.();
    if (replace) router.replace(href);
    else router.push(href);
  };

  if (words.length === 0 && onTry)
    return (
      <section aria-label="Search ideas">
        <p className="text-sm text-secondary">Find a token, market, trader or site, or just say what you want to do.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {["Send", "ETH", "49ers", "Lend", "Cash out"].map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onTry(q)}
              className="min-h-[44px] rounded-pill border border-border px-4 text-sm font-medium text-secondary hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
            >
              {q}
            </button>
          ))}
        </div>
      </section>
    );

  if (words.length === 0) {
    const run = (id: ActionId) => {
      recordUse(id);
      go(actionById(id).href);
    };
    return (
      <div className="flex flex-col gap-4">
        <ActionList actions={allowed} onRun={run} solid />
      </div>
    );
  }

  const loading = !portfolio || condition === "loading";
  const failed = condition === "error";
  // Nothing we could not load is shown, and nothing is said to be missing because of it.
  const data = loading || failed ? null : portfolio;

  // Name matches come before matches on a keyword or description.
  const actions = allowed.filter((a) => has(a.label, a.short, ...(a.keywords ?? [])))
    .sort((a, b) => Number(has(b.label, b.short)) - Number(has(a.label, a.short)))
    .slice(0, 3);
  const own = (data?.tokens ?? []).filter((t) => !t.unverified && has(t.name, t.ticker));
  const ownPredictions = (data?.predictions ?? []).filter((p) => has(p.market));
  const ownSet = new Set(own.map((t) => t.symbol));
  const places = PLACES.map((p) => (p.href === "/history" && !proposed ? { ...p, label: "History" } : p))
    .filter((p) => has(p.label, ...p.keywords))
    .sort((a, b) => Number(has(b.label)) - Number(has(a.label)));
  const accounts = (portfolio?.accounts ?? []).filter((a) => has(a.name));
  const market = [...MARKET, ...RWA_MARKET, LOOKALIKE].filter((m) => !ownSet.has(m.symbol) && has(m.name, m.ticker));
  const predictions = PREDICTIONS.filter((p) => has(p.question, p.topic));
  const traders = TRADERS.filter((t) => has(t.name, t.focus));
  const sites = SITES.filter((s) => has(s.name, s.what, s.job));
  const none = !loading && !actions.length && !places.length && !accounts.length && !own.length && !ownPredictions.length && !market.length && !predictions.length && !traders.length && !sites.length;

  const nav = { replace, onLeave };
  return (
    <div data-results aria-live="polite" className="flex flex-col gap-5">
      {failed ? (
        <p className={`p-4 text-sm text-secondary ${card}`}>We can&apos;t load your tokens or prices right now, so they aren&apos;t shown here. Your assets are safe.</p>
      ) : (
        <ConditionBanner />
      )}
      {none && (
        <p className={`p-4 text-sm text-secondary ${card}`}>
          Nothing matches &ldquo;{query.trim()}&rdquo;. Try a token name, or something you want to do, like &ldquo;send&rdquo;.
        </p>
      )}
      {actions.length > 0 && (
        <Group title="Do it now">
          {actions.map((a) => {
            const Icon = a.icon;
            return (
              <Row {...nav} key={a.id} href={a.href} title={a.label} sub={a.description} onPick={() => recordUse(a.id)}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-bg">
                  <Icon size={18} strokeWidth={2.25} />
                </span>
              </Row>
            );
          })}
        </Group>
      )}
      {(own.length > 0 || ownPredictions.length > 0) && (
        <Group title="You own">
          {own.map((t) => (
            <Row
              {...nav}
              key={t.symbol}
              href={`/token/${t.symbol}`}
              title={t.name}
              sub={t.networks && t.networks.length > 1 ? `All networks · ${t.networks.length}` : t.ticker}
              right={privacy ? HIDDEN : formatUsd(t.valueUsd)}
            >
              <TokenAvatar symbol={t.symbol} ticker={t.ticker} size={36} />
            </Row>
          ))}
          {ownPredictions.map((p) => (
            <Row {...nav} key={p.id} href={`/market?id=${p.marketId}`} title={p.market} sub={`${p.side} · ${p.marketPct}% chance`} right={privacy ? HIDDEN : formatUsd(p.valueUsd)}>
              <Round><TargetIcon size={18} /></Round>
            </Row>
          ))}
        </Group>
      )}
      {loading && (
        <section aria-busy="true" aria-label="Loading what you own">
          <SkeletonRow />
        </section>
      )}
      {(places.length > 0 || accounts.length > 0) && (
        <Group title="Go to">
          {places.map((p) => (
            <Row {...nav} key={p.href} href={p.href} title={p.label} sub={p.hint}>
              <Round><p.Icon size={18} /></Round>
            </Row>
          ))}
          {accounts.map((a) => (
            <Row
              {...nav}
              key={a.id}
              href="/home"
              title={a.name}
              sub={a.current ? "The account you're using" : "Switch to this account"}
              right={failed || loading ? undefined : privacy ? HIDDEN : formatUsd(a.totalUsd)}
              onPick={() => patch({ accountId: a.id })}
            >
              <Round>{a.current ? <CheckIcon size={18} /> : <WalletIcon size={18} />}</Round>
            </Row>
          ))}
        </Group>
      )}
      {market.length > 0 && (
        <Group title="Trade">
          {market.slice(0, 4).map((m) => (
            <Row
              {...nav}
              key={m.symbol}
              href={`/token/${m.symbol}`}
              title={m.name}
              sub={m === LOOKALIKE ? "SEND · A token, not the action" : m.ticker}
              right={failed || loading ? undefined : formatPrice(m.priceUsd)}
            >
              <TokenAvatar symbol={m.symbol} ticker={m.ticker} size={36} />
            </Row>
          ))}
        </Group>
      )}
      {predictions.length > 0 && (
        <Group title="Predict">
          {predictions.map((p) => (
            <Row {...nav} key={p.id} href={`/explore?room=predict&open=${p.id}`} title={p.question} sub={p.closes} right={failed || loading ? undefined : `${p.yesCents}%`}>
              <Round><TargetIcon size={18} /></Round>
            </Row>
          ))}
        </Group>
      )}
      {traders.length > 0 && (
        <Group title="Follow">
          {traders.map((t) => (
            <Row {...nav} key={t.id} href={`/trader?id=${t.id}`} title={t.name} sub={t.focus}>
              <Round><UsersIcon size={18} /></Round>
            </Row>
          ))}
        </Group>
      )}
      {sites.length > 0 && (
        <Group title="Visit">
          {sites.map((s) => (
            <Row {...nav} key={s.id} href={`/site?id=${s.id}`} title={s.name} sub={s.what}>
              <SiteMark site={s} />
            </Row>
          ))}
        </Group>
      )}
    </div>
  );
}

const Round = ({ children }: { children: ReactNode }) => (
  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-raised text-secondary">{children}</span>
);

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-1 text-sm font-medium text-secondary">{title}</h2>
      <ul className={`divide-y divide-border overflow-hidden ${card}`}>{children}</ul>
    </section>
  );
}

function Row({ href, title, sub, right, replace, onLeave, onPick, children }: { href: string; title: string; sub: string; right?: string; replace?: boolean; onLeave?: () => void; onPick?: () => void; children: ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        replace={replace}
        data-result={title.toLowerCase()}
        onClick={() => {
          onPick?.();
          onLeave?.();
        }}
        className="flex min-h-[56px] items-center gap-3 px-3 py-2 hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
      >
        {children}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{title}</span>
          <span className="block truncate text-xs text-muted">{sub}</span>
        </span>
        {right ? <span className="font-display text-sm">{right}</span> : <ChevronRightIcon size={16} className="text-muted" />}
      </Link>
    </li>
  );
}
