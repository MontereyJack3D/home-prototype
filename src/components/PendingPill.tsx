import Link from "next/link";
import { CheckIcon, SpinnerIcon } from "@/components/icons";

export type PendingPillProps = {
  label: string;
  /** "confirmed" is the brief moment before the pill is removed. */
  status?: "pending" | "confirmed";
  /** Opens the receipt. */
  href: string;
};

/** Below the balance, only while a transaction is in flight. */
export function PendingPill({ label, status = "pending", href }: PendingPillProps) {
  const done = status === "confirmed";
  return (
    <Link
      href={href}
      aria-live="polite"
      aria-label={`${label}. ${done ? "Confirmed" : "Pending. View details"}`}
      className={`inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-pill border px-4 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
        done
          ? "border-gain/40 bg-gain/10 text-gain"
          : "border-border bg-raised text-secondary hover:text-fg"
      }`}
    >
      {done ? (
        <CheckIcon size={14} strokeWidth={2.25} />
      ) : (
        <SpinnerIcon size={14} className="animate-spin text-accent motion-reduce:animate-none" />
      )}
      <span className="min-w-0 truncate">{label}</span>
      <span className="shrink-0 text-muted">· {done ? "Confirmed" : "Pending"}</span>
    </Link>
  );
}
