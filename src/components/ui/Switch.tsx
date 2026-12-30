"use client";

import type { ReactNode } from "react";

/** A labeled on/off row. The whole row is the target. */
export function SwitchRow({ label, hint, on, onChange, disabled, icon }: { label: string; hint?: ReactNode; on: boolean; onChange: (v: boolean) => void; disabled?: boolean; icon?: ReactNode }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="flex min-h-[60px] w-full items-center gap-3 rounded-card px-4 py-2 text-left hover:bg-raised disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-accent"
    >
      {icon && <span className="text-secondary">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className={`block font-medium ${disabled ? "text-muted" : ""}`}>{label}</span>
        {hint && <span className="block text-sm text-muted">{hint}</span>}
      </span>
      <span aria-hidden className={`flex h-7 w-12 shrink-0 items-center rounded-full border px-0.5 transition-colors motion-reduce:transition-none ${on ? "border-accent bg-accent" : "border-muted bg-raised"} ${disabled ? "opacity-50" : ""}`}>
        <span className={`h-5 w-5 rounded-full transition-transform motion-reduce:transition-none ${on ? "translate-x-[22px] bg-bg" : "bg-secondary"}`} />
      </span>
    </button>
  );
}
