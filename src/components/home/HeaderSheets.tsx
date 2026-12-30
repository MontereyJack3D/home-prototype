"use client";

import { useAppStore } from "@/lib/store";
import { BottomSheet } from "@/components/BottomSheet";
import { ClockIcon, InfoIcon, MenuIcon, ShieldIcon } from "@/components/icons";
import { RowLink } from "@/components/settings/parts";

const MENU = [
  { href: "/security", label: "Security and privacy", hint: "Lock, recovery phrase, approvals", Icon: ShieldIcon },
  { href: "/settings", label: "Settings", hint: "Shortcuts, currency, contacts, notifications", Icon: MenuIcon },
  { href: "/help", label: "Help", hint: "Short lessons and support", Icon: InfoIcon },
];

/** From the menu icon in the header. */
export function MenuSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  // Activity is a tab in the proposed bar, so it does not repeat here.
  const activityIsTab = useAppStore((s) => s.navVersion === "proposed" && !s.showBefore);
  return (
    <BottomSheet open={open} onClose={onClose} title="Menu" inPhoneFrame>
      <ul className="-mx-2">
        {!activityIsTab && (
          <li>
            <RowLink href="/history" label="History" hint="Every transaction, newest first" Icon={ClockIcon} onClick={onClose} />
          </li>
        )}
        {MENU.map((m) => (
          <li key={m.href}>
            <RowLink {...m} onClick={onClose} />
          </li>
        ))}
      </ul>
    </BottomSheet>
  );
}
