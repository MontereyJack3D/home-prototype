"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { Token } from "@/data/mock";
import { ChevronDownIcon, ChevronRightIcon, GlobeIcon } from "@/components/icons";
import { HIDDEN } from "@/components/BalanceBlock";
import { shares } from "@/components/AllocationBar";
import { formatUsd } from "@/lib/format";

export type TokenRowProps = {
  token: Token;
  /** Opens the token page. */
  href?: string;
  onClick?: () => void;
  privacy?: boolean;
};

// Neutral avatar tints. No brand logos or colors.
const TINTS = ["#7AA7FF", "#4ADE80", "#FBBF24", "#C4B5FD", "#67E8F9", "#F9A8D4"];
const tint = (s: string) => TINTS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];

/** Letter avatar in a neutral tint, with an optional all-networks badge. */
export function TokenAvatar({
  symbol,
  ticker,
  grouped = false,
  size = 40,
}: {
  symbol: string;
  ticker: string;
  grouped?: boolean;
  size?: number;
}) {
  const color = tint(symbol);
  return (
    <span className="relative shrink-0">
      <span
        aria-hidden
        className="flex items-center justify-center rounded-full font-semibold"
        style={{ backgroundColor: `${color}26`, color, width: size, height: size, fontSize: size * 0.3 }}
      >
        {ticker.slice(0, 3).toUpperCase()}
      </span>
      {grouped && (
        <span
          aria-hidden
          title="All networks"
          className="absolute -bottom-0.5 -right-0.5 flex h-[18px] w-[18px] items-center justify-center rounded-full border-2 border-surface bg-raised text-secondary"
        >
          <GlobeIcon size={10} strokeWidth={2.25} />
        </span>
      )}
    </span>
  );
}

/**
 * One row per asset. Tapping the row opens the token page.
 * A token held on several networks also gets a chevron that shows or hides
 * the by-network breakdown in place, so checking where money sits never
 * leaves Home.
 */
export function TokenRow({ token, href, onClick, privacy }: TokenRowProps) {
  const grouped = !!token.networks && token.networks.length > 1;
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const money = (n: number) => (privacy ? HIDDEN : formatUsd(n));

  const body = (
    <>
      <TokenAvatar symbol={token.symbol} ticker={token.ticker} grouped={grouped} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{token.name}</span>
        <span className="block text-sm leading-snug text-muted">
          {grouped ? `All networks · ${token.networks!.length}` : token.ticker}
          {token.note && <span className="text-secondary"> · {token.note}</span>}
          {token.unverified && <span className="text-warning"> · Unverified, likely a scam</span>}
        </span>
      </span>
      <span className="font-display font-medium">{money(token.valueUsd)}</span>
      {(href || onClick) && !grouped && <ChevronRightIcon size={16} className="text-muted" />}
    </>
  );

  const cls =
    "flex min-h-[56px] min-w-0 flex-1 items-center gap-3 rounded-card px-2 py-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent";
  const label = `${token.name}${grouped ? `, on ${token.networks!.length} networks` : ""}, ${money(token.valueUsd)}`;

  const main = href ? (
    <Link href={href} aria-label={label} className={cls}>
      {body}
    </Link>
  ) : onClick ? (
    <button type="button" onClick={onClick} aria-label={label} className={cls}>
      {body}
    </button>
  ) : (
    <div className={cls.replace("hover:bg-raised ", "")}>{body}</div>
  );

  if (!grouped || (!href && !onClick)) return main;

  const nets = token.networks!;
  const pct = shares(nets.map((n) => n.valueUsd));

  return (
    <div className={open ? "rounded-card bg-surface" : undefined}>
      <div className="flex items-center">
        {main}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={`${open ? "Hide" : "Show"} ${token.name} by network`}
          className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-muted hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ChevronDownIcon size={18} className={`transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </div>
      {open && (
        <ul id={panelId} aria-label={`${token.name} by network`} className="pb-2 pl-[60px] pr-3">
          {nets.map((n, i) => (
            <li key={n.network} className="flex min-h-[44px] items-center gap-3 border-t border-border py-2 first:border-t-0">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{n.network}</span>
                <span className="block text-xs text-muted">
                  {privacy ? HIDDEN : `${n.amount} ${token.ticker}`} · {pct[i]}%
                </span>
              </span>
              <span className="font-display text-sm">{money(n.valueUsd)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
