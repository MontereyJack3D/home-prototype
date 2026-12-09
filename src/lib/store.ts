"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_SHORTCUTS, type ActionId } from "@/lib/actions";
import { MOCK, type PendingTx, type UserState } from "@/data/mock";

export type { PendingTx, UserState };

const MUTE_MS = 14 * 24 * 60 * 60 * 1000; // "Not now" mutes a suggestion type for 14 days

type AppState = {
  userState: UserState;
  privacyMode: boolean;
  /** The 4 shortcuts shown on Home, per user state. Seeded from the defaults in SPEC.md. */
  pinnedShortcuts: Record<UserState, ActionId[]>;
  /** Suggestion type -> time it was dismissed with "Not now". */
  dismissedSuggestions: Record<string, number>;
  pendingTx: PendingTx | null;

  /** Demo only: compare against the current Home. Wired up later. */
  showBefore: boolean;

  setUserState: (s: UserState) => void;
  togglePrivacy: () => void;
  pinShortcut: (id: ActionId) => void;
  unpinShortcut: (id: ActionId) => void;
  dismissSuggestion: (type: string) => void;
  isSuggestionMuted: (type: string) => boolean;
  startPendingTx: (label: string) => void;
  confirmPendingTx: () => void;
  setShowBefore: (v: boolean) => void;
};

export const useAppStore = create<AppState>()(
  persist(
  (set, get) => ({
  userState: "holder",
  privacyMode: false,
  pinnedShortcuts: {
    new: [...DEFAULT_SHORTCUTS.new],
    holder: [...DEFAULT_SHORTCUTS.holder],
    trader: [...DEFAULT_SHORTCUTS.trader],
  },
  dismissedSuggestions: {},
  pendingTx: null, // set from the selected user once saved state loads
  showBefore: false,

  // Switching state loads that user's in-flight transaction, if any.
  setUserState: (userState) => set({ userState, pendingTx: MOCK[userState].pendingTx }),
  togglePrivacy: () => set((s) => ({ privacyMode: !s.privacyMode })),

  // The shortcut row always holds 4. Pinning a new one replaces the last slot.
  pinShortcut: (id) =>
    set((s) => {
      const current = s.pinnedShortcuts[s.userState];
      if (current.includes(id)) return s;
      const next = [...current.slice(0, 3), id];
      return { pinnedShortcuts: { ...s.pinnedShortcuts, [s.userState]: next } };
    }),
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
    })),
  isSuggestionMuted: (type) => {
    const at = get().dismissedSuggestions[type];
    return at !== undefined && Date.now() - at < MUTE_MS;
  },

  startPendingTx: (label) =>
    set({ pendingTx: { id: crypto.randomUUID(), label, status: "pending" } }),
  confirmPendingTx: () => set({ pendingTx: null }),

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
      dismissedSuggestions: s.dismissedSuggestions,
      showBefore: s.showBefore,
    }),
    // Rehydrate after mount (see StoreHydrator) so server and first client render match.
    skipHydration: true,
    // pendingTx is not saved: restore the selected user's in-flight tx after loading.
    onRehydrateStorage: () => (state) => {
      if (state) useAppStore.setState({ pendingTx: MOCK[state.userState].pendingTx });
    },
  },
  ),
);
