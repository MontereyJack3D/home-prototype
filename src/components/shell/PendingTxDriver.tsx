"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAppStore } from "@/lib/store";

const DEFAULT_CONFIRMS_AFTER_MS = 10_000;
const CONFIRMED_SHOWS_FOR_MS = 1_500;

/**
 * Runs the pending transaction on every screen: confirms after its delay,
 * shows "Confirmed" briefly, then removes the pill.
 */
export function PendingTxDriver() {
  const pendingTx = useAppStore((s) => s.pendingTx);
  const markConfirmed = useAppStore((s) => s.markPendingConfirmed);
  const clear = useAppStore((s) => s.confirmPendingTx);
  const id = pendingTx?.id;
  const status = pendingTx?.status;
  const after = pendingTx?.resolveAfterMs ?? DEFAULT_CONFIRMS_AFTER_MS;
  const onHome = usePathname() === "/home";
  // Onboarding pills count down only while Home is on screen.
  const waiting = !!pendingTx?.startOnHome && !onHome && status === "pending";

  useEffect(() => {
    if (!id || waiting) return;
    const t =
      status === "pending"
        ? setTimeout(markConfirmed, after)
        : setTimeout(clear, CONFIRMED_SHOWS_FOR_MS);
    return () => clearTimeout(t);
  }, [id, status, after, waiting, markConfirmed, clear]);

  return null;
}
