"use client";

import { useId, useState } from "react";
import type { Token } from "@/data/mock";
import { TokenRow } from "@/components/TokenRow";
import { HIDDEN } from "@/components/BalanceBlock";
import { ChevronDownIcon, ShieldIcon } from "@/components/icons";
import { formatUsd } from "@/lib/format";

/** Tokens worth less than this fold into "Small balances". */
export const SMALL_BALANCE_USD = 1;

/**
 * Token rows for Home. Anything under $1 starts folded into one "Small
 * balances" row with its count and total. That keeps dust out of the way and
 * hides unrequested airdrops, a common scam, until the user asks to see them.
 */
export function TokenList({ tokens, privacy }: { tokens: Token[]; privacy: boolean }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const big = tokens.filter((t) => t.valueUsd >= SMALL_BALANCE_USD && !t.unverified);
  const small = tokens.filter((t) => t.valueUsd < SMALL_BALANCE_USD || t.unverified);
  const smallUsd = small.reduce((a, t) => a + Math.round(t.valueUsd * 100), 0) / 100;
  const flagged = small.filter((t) => t.unverified).length;

  const row = (t: Token) => (
    <TokenRow key={t.symbol} token={t} href={t.inMoney ? "/money" : t.unverified ? "/security?see=tokens" : `/token/${t.symbol}`} privacy={privacy} />
  );

  return (
    <div className="-mx-2">
      {big.map(row)}
      {small.length > 0 && (
        <div className="mt-1">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={panelId}
            className="flex min-h-[56px] w-full items-center gap-3 rounded-card px-2 py-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised text-muted">
              <ShieldIcon size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Small balances</span>
              <span className="block text-sm text-muted">
                {small.length} {small.length === 1 ? "token" : "tokens"} under $1
                {flagged > 0 && `, ${flagged} unverified`}
              </span>
            </span>
            <span className="font-display font-medium">{privacy ? HIDDEN : formatUsd(smallUsd)}</span>
            <span className="flex items-center gap-1 text-sm font-medium text-accent">
              {open ? "Hide" : "Show"}
              <ChevronDownIcon size={16} className={`transition-transform ${open ? "rotate-180" : ""}`} />
            </span>
          </button>
          {open && (
            <div id={panelId} role="region" aria-label="Small balances">
              <p className="px-2 pb-2 text-xs text-muted">
                Hidden by default. Tokens you did not ask for are often scams: do not open links or approve anything from them.
              </p>
              {small.map(row)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
