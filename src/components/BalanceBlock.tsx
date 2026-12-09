"use client";

import type { ReactNode } from "react";
import { EyeIcon, EyeOffIcon, SpinnerIcon } from "@/components/icons";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatChange, formatUsd, pnlColor } from "@/lib/format";

export const HIDDEN = "••••••";

export type BalanceBlockProps = {
  /** null while loading: skeleton, never $0. */
  totalUsd: number | null;
  changeUsd?: number;
  changePct?: number;
  /** Freshness line, e.g. "Updated 12s ago". */
  updatedLabel?: string;
  privacy?: boolean;
  onTogglePrivacy?: () => void;
  /** Data is on screen and a refresh is running. */
  refreshing?: boolean;
  /** Hide the "today" line, e.g. for an empty first-session wallet. */
  showChange?: boolean;
  /** Extra line under today's change, e.g. open P&L. */
  extra?: ReactNode;
};

/** Large total, today's change, freshness line. Tap the total to hide amounts. */
export function BalanceBlock({
  totalUsd,
  changeUsd = 0,
  changePct = 0,
  updatedLabel = "Updated 12s ago",
  privacy = false,
  onTogglePrivacy,
  refreshing = false,
  showChange = true,
  extra,
}: BalanceBlockProps) {
  if (totalUsd === null) {
    return (
      <section aria-label="Balance" aria-busy="true" className="space-y-2">
        <Skeleton className="h-12 w-48" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-24" />
      </section>
    );
  }

  return (
    <section aria-label="Balance">
      <button
        type="button"
        onClick={onTogglePrivacy}
        aria-pressed={privacy}
        aria-label={privacy ? "Balance hidden. Show amounts" : `Balance ${formatUsd(totalUsd)}. Hide amounts`}
        className="group flex items-center gap-2 rounded-card text-left focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="font-display text-5xl font-semibold tracking-tight">
          {privacy ? HIDDEN : formatUsd(totalUsd)}
        </span>
        <span className="text-muted opacity-60 transition-opacity group-hover:opacity-100">
          {privacy ? <EyeIcon size={18} /> : <EyeOffIcon size={18} />}
        </span>
      </button>
      {showChange && (
        <p className={`mt-1 text-sm ${privacy ? "text-muted" : pnlColor(changeUsd)}`}>
          {privacy ? HIDDEN : formatChange(changeUsd, changePct)}
        </p>
      )}
      {extra}
      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted" aria-live="polite">
        {refreshing ? (
          <>
            <SpinnerIcon size={12} className="animate-spin" />
            Updating
          </>
        ) : (
          updatedLabel
        )}
      </p>
    </section>
  );
}
