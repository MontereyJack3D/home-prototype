"use client";

import Link from "next/link";
import { useAppStore } from "@/lib/store";
import { BottomSheet } from "@/components/BottomSheet";
import { ChevronRightIcon, ClockIcon, ShieldIcon, InfoIcon, MenuIcon } from "@/components/icons";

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
