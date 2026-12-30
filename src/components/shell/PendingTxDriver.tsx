"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAppStore, type UserState } from "@/lib/store";

const CONFIRMED_SHOWS_FOR_MS = 1_500;
const TICK_MS = 250;
const USERS: UserState[] = ["new", "holder", "trader"];

/**
 * Runs everything in flight, on every screen. When one confirms, its change is
 * written to the ledger with a full Activity entry, the pill shows "Confirmed"
 * briefly, then goes away.
 */
export function PendingTxDriver() {
  const any = useAppStore((s) => USERS.some((u) => s.personas[u].pending.length > 0));
  const path = usePathname();
  const onHome = path === "/home" || path === "/receipt";

  useEffect(() => {
    if (!any) return;
    const tick = () => {
      const s = useAppStore.getState();
      const now = Date.now();
      for (const u of USERS)
        for (const x of s.personas[u].pending) {
          if (x.status === "confirmed") {
            if (now - (x.confirmedAt ?? 0) >= CONFIRMED_SHOWS_FOR_MS) s.clearPending(u, x.id);
          } else if (x.startedAt === null) {
            // First-run pills count down only while Home (or their receipt) is on screen, so they are seen there.
            if (u === s.userState && (!x.startOnHome || onHome)) s.beginPending(u, x.id);
          } else if (now - x.startedAt >= (x.resolveAfterMs ?? 0)) s.settlePending(u, x.id);
        }
    };
    const t = setInterval(tick, TICK_MS);
    return () => clearInterval(t);
  }, [any, onHome]);

  return null;
}
