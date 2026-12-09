import Link from "next/link";
import type { Token } from "@/data/mock";
import { ChevronRightIcon, GlobeIcon } from "@/components/icons";
import { HIDDEN } from "@/components/BalanceBlock";
import { formatUsd } from "@/lib/format";

export type TokenRowProps = {
  token: Token;
  /** Grouped tokens usually open the token drawer. */
  href?: string;
  onClick?: () => void;
  privacy?: boolean;
};

// Neutral avatar tints. No brand logos or colors.
const TINTS = ["#7AA7FF", "#4ADE80", "#FBBF24", "#C4B5FD", "#67E8F9", "#F9A8D4"];
const tint = (s: string) => TINTS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];

/** One row per asset. Grouped tokens get the all-networks badge and "All networks · N". */
export function TokenRow({ token, href, onClick, privacy }: TokenRowProps) {
  const grouped = !!token.networks && token.networks.length > 1;
  const color = tint(token.symbol);

  const body = (
    <>
      <span className="relative shrink-0">
        <span
          aria-hidden
          className="flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold"
          style={{ backgroundColor: `${color}26`, color }}
        >
          {token.ticker.slice(0, 3).toUpperCase()}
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
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{token.name}</span>
        <span className="block text-sm leading-snug text-muted">
          {grouped ? `All networks · ${token.networks!.length}` : token.ticker}
          {token.note && <span className="text-secondary"> · {token.note}</span>}
        </span>
      </span>
      <span className="font-display font-medium">{privacy ? HIDDEN : formatUsd(token.valueUsd)}</span>
      {(href || onClick) && <ChevronRightIcon size={16} className="text-muted" />}
    </>
  );

  const cls =
    "flex min-h-[56px] w-full items-center gap-3 rounded-card px-2 py-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent";
  const label = `${token.name}${grouped ? `, on ${token.networks!.length} networks` : ""}`;

  if (href)
    return (
      <Link href={href} scroll={false} aria-label={label} className={cls}>
        {body}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} aria-label={label} className={cls}>
        {body}
      </button>
    );
  return <div className={cls.replace("hover:bg-raised ", "")}>{body}</div>;
}
