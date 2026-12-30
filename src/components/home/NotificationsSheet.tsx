"use client";

import Link from "next/link";
import { useState } from "react";
import type { Notice, NoticeKind } from "@/data/mock";
import type { Portfolio } from "@/lib/balanceService";
import { useAppStore } from "@/lib/store";
import { ago } from "@/lib/timeline";
import { BottomSheet } from "@/components/BottomSheet";
import { AlertTriangleIcon, CandlesIcon, CheckIcon, ChevronRightIcon, ReceiveIcon, UsersIcon, type IconComponent } from "@/components/icons";

const KIND: Record<NoticeKind, { label: string; Icon: IconComponent; cls: string }> = {
  incoming: { label: "Incoming funds", Icon: ReceiveIcon, cls: "bg-gain/15 text-gain" },
  position: { label: "Position alert", Icon: CandlesIcon, cls: "bg-warning/15 text-warning" },
  resolved: { label: "Prediction resolved", Icon: CheckIcon, cls: "bg-accent/15 text-accent" },
  copy: { label: "Copy a trader", Icon: UsersIcon, cls: "bg-accent/15 text-accent" },
  service: { label: "Service incident", Icon: AlertTriangleIcon, cls: "bg-warning/15 text-warning" },
};

/** Bell count: unread notices not yet seen in the sheet. */
export function useUnreadCount(data: Portfolio | null) {
  const seen = useAppStore((s) => s.seenNotifications);
  return data?.notifications.filter((n) => n.unread && !seen.includes(n.id)).length ?? 0;
}

/**
 * Bell state. Opening clears the bell count; the items that were new keep a
 * "New" dot until the sheet is opened again.
 */
export function useNotificationsSheet(data: Portfolio | null) {
  const seen = useAppStore((s) => s.seenNotifications);
  const markSeen = useAppStore((s) => s.markNotificationsSeen);
  const [open, setOpen] = useState(false);
  const [freshIds, setFreshIds] = useState<string[]>([]);
  const openSheet = () => {
    const fresh = (data?.notifications ?? []).filter((n) => n.unread && !seen.includes(n.id)).map((n) => n.id);
    setFreshIds(fresh);
    if (fresh.length) markSeen(fresh);
    setOpen(true);
  };
  return { open, freshIds, openSheet, close: () => setOpen(false) };
}

/** Opened from the bell: incoming funds on any network, position alerts and resolved predictions. */
export function NotificationsSheet({
  open,
  onClose,
  data,
  freshIds,
}: {
  open: boolean;
  onClose: () => void;
  data: Portfolio | null;
  freshIds: string[];
}) {
  const items = data?.notifications ?? [];
  const now = Math.max(data?.loadedAt ?? 0, items[0]?.at ?? 0);

  return (
    <BottomSheet open={open} onClose={onClose} title="Notifications" inPhoneFrame>
      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-secondary">
          Nothing yet. When something arrives or a position needs you, it shows here.
        </p>
      ) : (
        <ul className="-mx-2 pb-2">
          {items.map((n) => (
            <NoticeRow key={n.id} n={n} isNew={freshIds.includes(n.id)} now={now} onOpen={onClose} />
          ))}
        </ul>
      )}
    </BottomSheet>
  );
}

function NoticeRow({ n, isNew, now, onOpen }: { n: Notice & { at: number }; isNew: boolean; now: number; onOpen: () => void }) {
  const k = KIND[n.kind];
  const body = (
    <>
      <span className={`mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${k.cls}`}>
        <k.Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-xs text-muted">
          {k.label} · {ago(n.at, now)}
          {isNew && (
            <span className="inline-flex items-center gap-1 font-medium text-accent">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-accent" />
              New
            </span>
          )}
        </span>
        <span className="mt-1 block font-medium text-fg">{n.title}</span>
        <span className="mt-1 block text-sm text-secondary">{n.body}</span>
      </span>
      <ChevronRightIcon size={16} className="mt-3 shrink-0 text-muted" />
    </>
  );
  return (
    <li>
      <Link href={n.href} scroll={false} onClick={onOpen} className="flex gap-3 rounded-card px-2 py-3 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
        {body}
      </Link>
    </li>
  );
}
