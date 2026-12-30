"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_SHORTCUTS, type ActionId } from "@/lib/actions";
import { MOCK, type PendingTx, type UsageCounts, type UserState } from "@/data/mock";
import type { Condition } from "@/lib/condition";
import { pendingLabel, type FirstMove } from "@/lib/firstMove";

export type { PendingTx, UserState };

export const MAX_SHORTCUTS = 4;

/** Counted from when Home shows, so the pill is seen there. */
const ONBOARDING_RESOLVES_AFTER_MS = 6_000;

export type PinResult =
  | { status: "already" }
  | { status: "added" }
  | { status: "replaced"; replaced: ActionId };

/** Index of the least used shortcut. Ties go to the one furthest right. */
export function leastUsedIndex(row: ActionId[], usage: UsageCounts): number {
  let idx = row.length - 1;
  for (let i = row.length - 1; i >= 0; i--) {
    if ((usage[row[i]] ?? 0) < (usage[row[idx]] ?? 0)) idx = i;
  }
  return idx;
}

const seedShortcuts = (): Record<UserState, ActionId[]> => ({
  new: [...DEFAULT_SHORTCUTS.new],
  holder: [...DEFAULT_SHORTCUTS.holder],
  trader: [...DEFAULT_SHORTCUTS.trader],
});

const seedUsage = (): Record<UserState, UsageCounts> => ({
  new: { ...MOCK.new.usage },
  holder: { ...MOCK.holder.usage },
  trader: { ...MOCK.trader.usage },
});

const MUTE_MS = 14 * 24 * 60 * 60 * 1000; // "Not now" mutes a suggestion type for 14 days

/**
 * Which bottom bar the prototype shows.
 * current: Home, Explore, Money, Social and a floating +.
 * proposed: Home, Explore, Money, Activity. The + goes away; its actions open from search in the header.
 */
export type NavVersion = "current" | "proposed";

type AppState = {
  userState: UserState;
  privacyMode: boolean;
  /** The 4 shortcuts shown on Home, per user state. Seeded from the defaults in SPEC.md. */
  pinnedShortcuts: Record<UserState, ActionId[]>;
  /** Action use counts per user state. Counting never reorders the row: shortcuts never change mid-session. */
  usage: Record<UserState, UsageCounts>;
  /** Suggestion type -> time it was dismissed with "Not now". */
  dismissedSuggestions: Record<string, number>;
  pendingTx: PendingTx | null;

  /**
   * Set when a New user completes an onboarding path. While set and userState is
   * holder, Home shows the account that first move produced instead of the Holder persona.
   */
  firstMove: FirstMove | null;

  /** Demo only: compare against the current Home. Wired up later. */
  showBefore: boolean;

  /** Demo only: which bottom bar to show. */
  navVersion: NavVersion;
  setNavVersion: (v: NavVersion) => void;

  /** Demo only: what is going wrong, if anything. Not saved. */
  condition: Condition;
  setCondition: (c: Condition) => void;
  /** "Try again": show loading briefly, then recover. */
  retryCondition: () => void;

  /** Demo controls: picking a persona always shows that persona, so it clears any first move. */
  setUserState: (s: UserState) => void;
  completeOnboarding: (move: FirstMove) => void;
  togglePrivacy: () => void;
  /** Add to the row; when full, replace the least used shortcut. Only an explicit Pin changes the row. */
  pinShortcut: (id: ActionId) => PinResult;
  recordUse: (id: ActionId) => void;
  resetDemo: () => void;
  unpinShortcut: (id: ActionId) => void;
  dismissSuggestion: (type: string) => void;
  isSuggestionMuted: (type: string) => boolean;
  unmuteSuggestion: (type: string) => void;
  /** Demo controls: show this suggestion rule on Home whether or not it fires. Not saved. */
  forcedSuggestion: string | null;
  forceSuggestion: (id: string | null) => void;
  startPendingTx: (label: string, resolveAfterMs?: number) => void;
  /** Show the confirmed state briefly; call confirmPendingTx after to remove the pill. */
  markPendingConfirmed: () => void;
  confirmPendingTx: () => void;
  /** Transactions confirmed this session (sends, first moves), newest first. Shown in History. Not saved. */
  sessionTx: { id: string; label: string; at: number }[];
  /** Notification ids the user has opened the sheet on. Clears the bell count. */
  seenNotifications: string[];
  markNotificationsSeen: (ids: string[]) => void;
  setShowBefore: (v: boolean) => void;
};

export const useAppStore = create<AppState>()(
  persist(
  (set, get) => ({
  userState: "holder",
  privacyMode: false,
  pinnedShortcuts: seedShortcuts(),
  usage: seedUsage(),
  dismissedSuggestions: {},
  pendingTx: null, // set from the selected user once saved state loads
  firstMove: null,
  showBefore: false,
  navVersion: "current",
  // The Before view has its own bar, so picking a bar always leaves it.
  setNavVersion: (navVersion) => set({ navVersion, showBefore: false }),

  condition: "normal",
  setCondition: (condition) => set({ condition, showBefore: false }),
  retryCondition: () => {
    set({ condition: "loading" });
    setTimeout(() => {
      if (get().condition === "loading") set({ condition: "normal" });
    }, 900);
  },

  // Switching state loads that user's in-flight transaction, if any.
  setUserState: (userState) =>
    set({ userState, firstMove: null, pendingTx: MOCK[userState].pendingTx }),
  completeOnboarding: (move) =>
    set({
      firstMove: move,
      userState: "holder",
      pendingTx: {
        id: crypto.randomUUID(),
        label: pendingLabel(move),
        status: "pending",
        resolveAfterMs: ONBOARDING_RESOLVES_AFTER_MS,
        startOnHome: true,
      },
    }),
  togglePrivacy: () => set((s) => ({ privacyMode: !s.privacyMode })),

  pinShortcut: (id) => {
    const s = get();
    const row = s.pinnedShortcuts[s.userState];
    if (row.includes(id)) return { status: "already" };
    let next: ActionId[];
    let result: PinResult;
    if (row.length < MAX_SHORTCUTS) {
      next = [...row, id];
      result = { status: "added" };
    } else {
      // Replace in place so the other shortcuts keep their positions.
      const i = leastUsedIndex(row, s.usage[s.userState]);
      next = row.map((x, j) => (j === i ? id : x));
      result = { status: "replaced", replaced: row[i] };
    }
    set({ pinnedShortcuts: { ...s.pinnedShortcuts, [s.userState]: next } });
    return result;
  },
  recordUse: (id) =>
    set((s) => {
      const u = s.usage[s.userState];
      return { usage: { ...s.usage, [s.userState]: { ...u, [id]: (u[id] ?? 0) + 1 } } };
    }),
  resetDemo: () =>
    set((s) => ({
      pinnedShortcuts: seedShortcuts(),
      usage: seedUsage(),
      dismissedSuggestions: {},
      privacyMode: false,
      firstMove: null,
      forcedSuggestion: null,
      seenNotifications: [],
      sessionTx: [],
      condition: "normal",
      pendingTx: MOCK[s.userState].pendingTx,
    })),
  unpinShortcut: (id) =>
    set((s) => ({
      pinnedShortcuts: {
        ...s.pinnedShortcuts,
        [s.userState]: s.pinnedShortcuts[s.userState].filter((x) => x !== id),
      },
    })),

  dismissSuggestion: (type) =>
    set((s) => ({
      dismissedSuggestions: { ...s.dismissedSuggestions, [type]: Date.now() },
      forcedSuggestion: s.forcedSuggestion === type ? null : s.forcedSuggestion,
    })),
  unmuteSuggestion: (type) =>
    set((s) => {
      const rest = { ...s.dismissedSuggestions };
      delete rest[type];
      return { dismissedSuggestions: rest };
    }),
  forcedSuggestion: null,
  forceSuggestion: (forcedSuggestion) => set({ forcedSuggestion }),
  isSuggestionMuted: (type) => {
    const at = get().dismissedSuggestions[type];
    return at !== undefined && Date.now() - at < MUTE_MS;
  },

  startPendingTx: (label, resolveAfterMs) =>
    set({ pendingTx: { id: crypto.randomUUID(), label, status: "pending", resolveAfterMs } }),
  markPendingConfirmed: () =>
    set((s) => (s.pendingTx ? { pendingTx: { ...s.pendingTx, status: "confirmed" } } : s)),
  confirmPendingTx: () =>
    set((s) => ({
      pendingTx: null,
      sessionTx: s.pendingTx
        ? [{ id: s.pendingTx.id, label: s.pendingTx.label, at: Date.now() }, ...s.sessionTx]
        : s.sessionTx,
    })),
  sessionTx: [],
  seenNotifications: [],
  markNotificationsSeen: (ids) =>
    set((s) => ({ seenNotifications: Array.from(new Set([...s.seenNotifications, ...ids])) })),

  setShowBefore: (showBefore) => set({ showBefore }),
  }),
  {
    // Demo state survives reloads and direct links. "Not now" mutes need this to last 14 days.
    name: "home-prototype",
    storage: createJSONStorage(() => localStorage),
    partialize: (s) => ({
      userState: s.userState,
      privacyMode: s.privacyMode,
      pinnedShortcuts: s.pinnedShortcuts,
      usage: s.usage,
      dismissedSuggestions: s.dismissedSuggestions,
      showBefore: s.showBefore,
      navVersion: s.navVersion,
      firstMove: s.firstMove,
      seenNotifications: s.seenNotifications,
    }),
    // Rehydrate after mount (see StoreHydrator) so server and first client render match.
    skipHydration: true,
    // pendingTx is not saved: restore the selected user's in-flight tx after loading.
    onRehydrateStorage: () => (state) => {
      if (state && !state.firstMove) useAppStore.setState({ pendingTx: MOCK[state.userState].pendingTx });
    },
  },
  ),
);
