"use client";

import Link from "next/link";
import { AlertTriangleIcon, ReceiveIcon } from "@/components/icons";
import { SystemBanner } from "@/components/SystemBanner";
import { CONDITION_COPY } from "@/lib/condition";
import { useAppStore } from "@/lib/store";

/** Banner for a problem that still leaves something useful on screen. */
export function ConditionBanner() {
  const condition = useAppStore((s) => s.condition);
  const retry = useAppStore((s) => s.retryCondition);
  const copy = CONDITION_COPY[condition];
  if (!copy) return null;
  return (
    <SystemBanner
      variant="incident"
      message={copy.message}
      action={copy.retry ? { label: "Try again", onClick: retry } : undefined}
    />
  );
}

/** Nothing could be loaded. Says what is safe, then what to do. Never shows $0. */
export function LoadError({ what, showReceive = false }: { what: string; showReceive?: boolean }) {
  const retry = useAppStore((s) => s.retryCondition);
  return (
    <section role="alert" className="rounded-card border border-border bg-surface p-5 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-warning/10 text-warning">
        <AlertTriangleIcon size={22} />
      </span>
      <h2 className="mt-3 font-display text-lg font-semibold">We can&apos;t load {what}</h2>
      <p className="mt-1 text-sm text-secondary">
        Your assets are safe. They live on their networks, not in this app. We just can&apos;t show them right now.
      </p>
      <button
        type="button"
        onClick={retry}
        className="mt-4 min-h-[48px] w-full rounded-pill bg-accent px-4 font-semibold text-bg hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Try again
      </button>
      {showReceive && (
        <Link
          href="/receive"
          className="mt-2 flex min-h-[48px] items-center justify-center gap-2 rounded-pill border border-border px-4 font-medium hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ReceiveIcon size={18} />
          Show my address
        </Link>
      )}
    </section>
  );
}
