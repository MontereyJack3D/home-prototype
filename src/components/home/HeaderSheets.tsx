"use client";

import Link from "next/link";
import type { Portfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";
import { useAppStore } from "@/lib/store";
import { HIDDEN } from "@/components/BalanceBlock";
import { BottomSheet } from "@/components/BottomSheet";
import { CheckIcon, ChevronRightIcon, ClockIcon, ShieldIcon, InfoIcon, MenuIcon } from "@/components/icons";

/** From the account name in the header. One account in this prototype. */
export function AccountSheet({ open, onClose, data }: { open: boolean; onClose: () => void; data: Portfolio | null }) {
  const privacy = useAppStore((s) => s.privacyMode);
  return (
    <BottomSheet open={open} onClose={onClose} title="Accounts" inPhoneFrame>
      {data && (
        <div className="flex min-h-[56px] items-center gap-3 rounded-card border border-accent bg-raised px-3">
          <span aria-hidden className="h-8 w-8 rounded-full bg-gradient-to-br from-accent to-gain" />
          <span className="flex-1">
            <span className="block font-medium">{data.accountName}</span>
            <span className="block text-sm text-muted">{privacy ? HIDDEN : formatUsd(data.totals.totalUsd)}</span>
          </span>
          <CheckIcon size={18} className="text-accent" aria-label="Current account" />
        </div>
      )}
      <p className="mt-4 pb-2 text-sm text-muted">
        Adding or importing another account is not part of this prototype.
      </p>
    </BottomSheet>
  );
}

const MENU = [
  { label: "Security and privacy", hint: "Recovery phrase, approvals, passcode", Icon: ShieldIcon },
  { label: "Settings", hint: "Currency, networks, notifications", Icon: MenuIcon },
  { label: "Help", hint: "Guides and support", Icon: InfoIcon },
];

/** From the menu icon in the header. */
export function MenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Activity is a tab in the proposed bar, so it does not repeat here.
  const activityIsTab = useAppStore((s) => s.navVersion === "proposed" && !s.showBefore);
  return (
    <BottomSheet open={open} onClose={onClose} title="Menu" inPhoneFrame>
      <ul className="-mx-2">
        {!activityIsTab && <li>
          <Link
            href="/history"
            onClick={onClose}
            className="flex min-h-[56px] items-center gap-3 rounded-card px-2 hover:bg-raised"
          >
            <ClockIcon size={20} className="text-secondary" />
            <span className="flex-1">
              <span className="block font-medium">History</span>
              <span className="block text-sm text-muted">Every transaction, newest first</span>
            </span>
            <ChevronRightIcon size={16} className="text-muted" />
          </Link>
        </li>}
        {MENU.map(({ label, hint, Icon }) => (
          <li key={label} className="flex min-h-[56px] items-center gap-3 px-2">
            <Icon size={20} className="text-secondary" />
            <span className="flex-1">
              <span className="block font-medium">{label}</span>
              <span className="block text-sm text-muted">{hint}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 pb-2 text-sm text-muted">
        {activityIsTab ? "These screens are not built in this prototype." : "Only History is built in this prototype."}
      </p>
    </BottomSheet>
  );
}
