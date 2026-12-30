"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { Portfolio } from "@/lib/balanceService";
import { HIDDEN } from "@/components/BalanceBlock";
import { TokenAvatar } from "@/components/TokenRow";
import { ChevronRightIcon, TargetIcon, UsersIcon } from "@/components/icons";
import { LOOKALIKE, PREDICTIONS, SITES, TRADERS } from "@/data/explore";
import { ACTIONS, MOBILE_ONLY } from "@/lib/actions";
import { formatPrice, formatUsd } from "@/lib/format";
import { MARKET, RWA_MARKET } from "@/lib/market";
import { useAppStore } from "@/lib/store";
import { card } from "./parts";
import { SiteMark } from "@/components/sites/SiteList";

/**
 * One search for everything, in a fixed order: actions, what you own, then the rest.
 * Actions have a solid icon that no token can have, so a token named "Send" can't pass for one.
 */
export function SearchResults({ query, data, onTry }: { query: string; data: Portfolio; onTry: (q: string) => void }) {
  const extension = useAppStore((s) => s.device === "extension");
  const privacy = useAppStore((s) => s.privacyMode);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const has = (...parts: string[]) => {
    const hay = parts.join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  };

  if (words.length === 0)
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

  // Name matches come before matches on a keyword or description.
  const actions = ACTIONS.filter((a) => !(extension && MOBILE_ONLY.includes(a.id)) && has(a.label, a.short, ...(a.keywords ?? [])))
    .sort((a, b) => Number(has(b.label, b.short)) - Number(has(a.label, a.short)))
    .slice(0, 3);
  const own = data.tokens.filter((t) => !t.unverified && has(t.name, t.ticker));
  const ownPredictions = data.predictions.filter((p) => has(p.market));
  const ownSet = new Set(own.map((t) => t.symbol));
  const market = [...MARKET, ...RWA_MARKET, LOOKALIKE].filter((m) => !ownSet.has(m.symbol) && has(m.name, m.ticker));
  const predictions = PREDICTIONS.filter((p) => has(p.question, p.topic));
  const traders = TRADERS.filter((t) => has(t.name, t.focus));
  const sites = SITES.filter((s) => has(s.name, s.what, s.job));
  const none = !actions.length && !own.length && !ownPredictions.length && !market.length && !predictions.length && !traders.length && !sites.length;

  return (
    <div aria-live="polite" className="flex flex-col gap-5">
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
              <Row key={a.id} href={a.href} title={a.label} sub={a.description}>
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
            <Row key={p.id} href={`/market?id=${p.marketId}`} title={p.market} sub={`${p.side} · ${p.marketPct}% chance`} right={privacy ? HIDDEN : formatUsd(p.valueUsd)}>
              <Round><TargetIcon size={18} /></Round>
            </Row>
          ))}
        </Group>
      )}
      {market.length > 0 && (
        <Group title="Trade">
          {market.slice(0, 4).map((m) => (
            <Row
              key={m.symbol}
              href={`/token/${m.symbol}`}
              title={m.name}
              sub={m === LOOKALIKE ? "SEND · A token, not the action" : m.ticker}
              right={formatPrice(m.priceUsd)}
            >
              <TokenAvatar symbol={m.symbol} ticker={m.ticker} size={36} />
            </Row>
          ))}
        </Group>
      )}
      {predictions.length > 0 && (
        <Group title="Predict">
          {predictions.map((p) => (
            <Row key={p.id} href={`/explore?room=predict&open=${p.id}`} title={p.question} sub={p.closes} right={`${p.yesCents}%`}>
              <Round><TargetIcon size={18} /></Round>
            </Row>
          ))}
        </Group>
      )}
      {traders.length > 0 && (
        <Group title="Follow">
          {traders.map((t) => (
            <Row key={t.id} href={`/trader?id=${t.id}`} title={t.name} sub={t.focus}>
              <Round><UsersIcon size={18} /></Round>
            </Row>
          ))}
        </Group>
      )}
      {sites.length > 0 && (
        <Group title="Visit">
          {sites.map((s) => (
            <Row key={s.id} href={`/site?id=${s.id}`} title={s.name} sub={s.what}>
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

function Row({ href, title, sub, right, children }: { href: string; title: string; sub: string; right?: string; children: ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex min-h-[56px] items-center gap-3 px-3 py-2 hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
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
