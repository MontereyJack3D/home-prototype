"use client";

import { useMemo } from "react";
import { useAppStore } from "@/lib/store";
import type { Portfolio } from "@/lib/balanceService";
import { buildContext, evaluateAll, pickSlots } from "@/lib/suggestions";

/** Every rule's result for this portfolio, plus what Home shows in each slot. */
export function useSuggestions(p: Portfolio | null) {
  const dismissed = useAppStore((s) => s.dismissedSuggestions);
  const isMuted = useAppStore((s) => s.isSuggestionMuted);
  const forced = useAppStore((s) => s.forcedSuggestion);
  return useMemo(() => {
    if (!p) return { results: [], safety: [], growth: null };
    const results = evaluateAll(buildContext(p), isMuted);
    return { results, ...pickSlots(results, forced) };
    // `dismissed` is read through isMuted; listed so a mute re-ranks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, dismissed, isMuted, forced]);
}
