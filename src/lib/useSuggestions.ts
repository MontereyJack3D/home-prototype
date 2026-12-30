"use client";

import { useMemo } from "react";
import { useAppStore } from "@/lib/store";
import type { Portfolio } from "@/lib/balanceService";
import { buildContext, evaluateAll, pickSlots } from "@/lib/suggestions";

/** Every rule's result for this portfolio, plus what Home shows in each slot. */
export function useSuggestions(p: Portfolio | null) {
  const dismissed = useAppStore((s) => s.dismissedSuggestions);
  const isMuted = useAppStore((s) => s.isSuggestionMuted);
  const personalize = useAppStore((s) => s.settings.personalize);
  const forced = useAppStore((s) => s.forcedSuggestion);
  return useMemo(() => {
    if (!p) return { results: [], safety: [], growth: null };
    const results = evaluateAll(buildContext(p), isMuted);
    const slots = pickSlots(results, forced);
    // Personalization off means no tips. Safety alerts always show, and so does one forced from Demo controls.
    return { results, ...slots, growth: personalize || slots.growth?.id === forced ? slots.growth : null };
    // `dismissed` is read through isMuted; listed so a mute re-ranks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p, dismissed, isMuted, forced, personalize]);
}
