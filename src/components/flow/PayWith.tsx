"use client";

import { useState } from "react";
import type { PayPlan } from "@/lib/pay";
import { BottomSheet } from "@/components/BottomSheet";
import { CheckIcon, ChevronDownIcon } from "@/components/icons";

/** One row that says what pays, and a sheet to change it. */
export function PayWith({ plan, onChange }: { plan: PayPlan; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const now = plan.options.find((o) => o.id === plan.id)!;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-[60px] w-full items-center gap-3 rounded-card border border-border bg-surface px-4 py-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-muted">Pay with</span>
          <span className="block font-medium">
            {now.label} <span className="font-normal text-muted">· {now.hint}</span>
          </span>
        </span>
        <span className="text-sm font-medium text-accent">Change</span>
        <ChevronDownIcon size={16} className="text-muted" />
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Pay with" inPhoneFrame>
        <ul className="-mx-2 pb-2">
          {plan.options.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                aria-pressed={o.id === plan.id}
                onClick={() => {
                  onChange(o.id);
                  setOpen(false);
                }}
                className="flex min-h-[60px] w-full items-center gap-3 rounded-card px-3 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span className="flex-1">
                  <span className="block font-medium">{o.label}</span>
                  <span className="block text-sm text-muted">{o.hint}</span>
                </span>
                {o.id === plan.id && <CheckIcon size={18} strokeWidth={2.25} className="text-accent" />}
              </button>
            </li>
          ))}
        </ul>
        <p className="pb-2 text-sm text-muted">Only tokens you have enough of are listed.</p>
      </BottomSheet>
    </>
  );
}
