import Link from "next/link";
import type { ReactNode } from "react";
import type { Perp, Prediction } from "@/data/mock";
import { AlertTriangleIcon, CandlesIcon, ChevronRightIcon, TargetIcon } from "@/components/icons";
import { HIDDEN } from "@/components/BalanceBlock";
import { formatPrice, formatSignedUsd, formatUsd, pnlColor } from "@/lib/format";

type Common = {
  privacy?: boolean;
  href?: string;
  /** Opens this when tapped, looks the same, and leaves room for an action button. */
  to?: string;
};

export type PositionCardProps =
  | (Common & { variant: "prediction"; position: Prediction })
  | (Common & {
      variant: "perp";
      position: Perp;
      /** Current price, used to say how far liquidation is. */
      markPrice?: number;
      /** Shown in the warning state, e.g. "Add margin". Ignored when the card is a link. */
      action?: { label: string; onClick: () => void };
    });

export function PositionCard(props: PositionCardProps) {
  return props.variant === "prediction" ? <PredictionBody {...props} /> : <PerpBody {...props} />;
}

function Shell({
  href,
  to,
  warning,
  label,
  children,
}: {
  href?: string;
  to?: string;
  warning?: boolean;
  label: string;
  children: ReactNode;
}) {
  const cls = `block rounded-card border p-4 transition-colors ${
    warning ? "border-warning/60 bg-warning/5" : "border-border bg-surface"
  } ${href ? "hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent" : ""}`;
  return href ? (
    <Link href={href} aria-label={label} className={cls}>
      {children}
    </Link>
  ) : (
    <article aria-label={label} className={to ? `relative ${cls} hover:bg-raised` : cls}>
      {/* Covers the card, so an action button inside can still be its own target. */}
      {to && <Link href={to} aria-label={`Open ${label}`} className="absolute inset-0 rounded-card focus-visible:outline-2 focus-visible:outline-accent" />}
      {children}
    </article>
  );
}

function Pnl({ value, privacy }: { value: number; privacy?: boolean }) {
  return (
    <span className={`text-sm ${privacy ? "text-muted" : pnlColor(value)}`}>
      {privacy ? HIDDEN : formatSignedUsd(value)}
    </span>
  );
}

function PredictionBody({ position: p, privacy, href, to }: Common & { position: Prediction }) {
  return (
    <Shell href={href} to={to} label={`Prediction: ${p.market}, ${p.side}`}>
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised text-accent">
          <TargetIcon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug">{p.market}</p>
          <p className="mt-1 text-sm text-muted">
            <span className="text-secondary">{p.side}</span> · {p.marketPct}% chance
          </p>
        </div>
        <div className="text-right">
          <p className="font-display font-medium">{privacy ? HIDDEN : formatUsd(p.valueUsd)}</p>
          <Pnl value={p.pnlUsd} privacy={privacy} />
        </div>
        {href && <ChevronRightIcon size={16} className="mt-1 text-muted" />}
      </div>
    </Shell>
  );
}

function PerpBody({
  position: p,
  privacy,
  href,
  to,
  markPrice,
  action,
}: Common & { position: Perp; markPrice?: number; action?: { label: string; onClick: () => void } }) {
  const distancePct =
    markPrice !== undefined ? (Math.abs(p.liqPrice - markPrice) / markPrice) * 100 : undefined;

  return (
    <Shell
      href={href}
      to={to}
      warning={p.nearLiquidation}
      label={`Perp: ${p.asset} ${p.leverage}x ${p.side}${p.nearLiquidation ? ", close to liquidation" : ""}`}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised text-fg">
          <CandlesIcon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">
            {p.asset} {p.leverage}x{" "}
            <span className={p.side === "Long" ? "text-gain" : "text-loss"}>{p.side}</span>
          </p>
          <p className="mt-1 text-sm text-muted">Perp · leverage</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted">P&amp;L</p>
          <Pnl value={p.pnlUsd} privacy={privacy} />
        </div>
        {href && <ChevronRightIcon size={16} className="mt-1 text-muted" />}
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-sm">
        <Stat label="Size" value={privacy ? HIDDEN : formatUsd(p.sizeUsd)} />
        <Stat label="Entry" value={formatPrice(p.entryPrice)} />
        <Stat
          label="Liq. price"
          value={formatPrice(p.liqPrice)}
          className={p.nearLiquidation ? "text-warning" : undefined}
        />
      </dl>

      {p.nearLiquidation && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm text-warning">
            <AlertTriangleIcon size={16} className="shrink-0" />
            {distancePct !== undefined
              ? `${distancePct.toFixed(1)}% from liquidation`
              : "Within 6% of liquidation"}
          </p>
          {action && !href && (
            <button
              type="button"
              onClick={action.onClick}
              className="relative min-h-[44px] shrink-0 rounded-pill bg-warning px-4 text-sm font-semibold text-bg hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warning"
            >
              {action.label}
            </button>
          )}
        </div>
      )}
    </Shell>
  );
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`font-medium ${className ?? "text-fg"}`}>{value}</dd>
    </div>
  );
}
