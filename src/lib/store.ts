"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { DEFAULT_SHORTCUTS, type ActionId } from "@/lib/actions";
import { MOCK, type NoticeSetting, type TraderDay, type UsageCounts, type UserState } from "@/data/mock";
import { CONTACTS, MONEY, RECENTS, type CardState, type Contact } from "@/data/accounts";
import { USED_SITES, type SiteAccess } from "@/data/explore";
import type { Condition } from "@/lib/condition";
import type { Effect, LedgerEntry, PendingTx, TxDraft } from "@/lib/ledger";

export type { PendingTx, UserState };

export const MAX_SHORTCUTS = 4;
const DEFAULT_RESOLVE_MS = 6_000;
const SAMPLE_RESOLVE_MS = 10_000;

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
 * proposed: Home, Explore, Money, Activity. The + goes away; its actions open from search, at the top of every tab.
 */
export type NavVersion = "current" | "proposed";

/** Mobile is a phone. Extension is the same app in a 380 by 600 panel on top of a site. */
export type Device = "mobile" | "extension";

/** Something the site behind the extension asked for. */
export type SiteAsk = { kind: "connect" } | { kind: "manage" } | { kind: "buy"; item: string };

// ---------- One demo user ----------

export type ExtraAccount = { id: string; name: string; address: string; how: "created" | "imported" };
export type Copying = { usd: number; paused: boolean; since: number };
export type Sharing = { trades: boolean; returns: boolean; sizes: boolean };

/**
 * Everything one demo user has done or changed. Kept per user, so switching
 * between New, Holder and Trader never mixes them up. Saved across reloads.
 */
export type Persona = {
  accountId: string;
  accountNames: Record<string, string>;
  extraAccounts: ExtraAccount[];
  /** Confirmed changes, newest first. */
  ledger: LedgerEntry[];
  /** In flight, newest first. */
  pending: PendingTx[];
  /** Every site and contract with any access. Visit, Activity and Security all read this. */
  sites: SiteAccess[];
  contacts: Contact[];
  recents: string[];
  watch: string[];
  /** Token symbols and collectible ids. */
  hiddenTokens: string[];
  card: CardState | null;
  following: string[];
  copying: Record<string, Copying>;
  /** Copied trades already reviewed or skipped. */
  handledCopies: string[];
  sharing: Sharing | null;
  /** Markets decided from Demo controls. */
  resolved: Record<string, "Yes" | "No">;
  /** Passed the short check before a first perps trade. */
  perpsReady: boolean;
  phraseChecked: boolean;
  noticeTypes: Record<NoticeSetting, boolean>;
  /** Which version of the Trader's sample data this is. No effect on New and Holder. */
  day: TraderDay;
};

/** The sample position already counts this purchase, so canceling it takes those shares back out. */
const SAMPLE_CANCEL: Effect[] = [{ t: "prediction", marketId: "m-arsenal", side: "Yes", shares: -10 / 0.7, costUsd: 0 }];

const samplePending = (state: UserState): PendingTx[] => {
  const seed = MOCK[state].pendingTx;
  if (!seed) return [];
  return [{ ...seed, accountId: "main", effects: [], createdAt: 0, startedAt: null, status: "pending", sample: true, resolveAfterMs: SAMPLE_RESOLVE_MS, about: "m-arsenal", cancelEffects: SAMPLE_CANCEL }];
};

export const initialPersona = (state: UserState, day: TraderDay = "steady"): Persona => ({
  accountId: "main",
  accountNames: {},
  extraAccounts: [],
  ledger: [],
  pending: samplePending(state),
  sites: USED_SITES[state].filter((x) => !(x.risky && day === "steady")),
  contacts: CONTACTS[state],
  recents: RECENTS[state],
  watch: MOCK[state].watchlist.map((w) => w.ticker.toLowerCase()),
  hiddenTokens: [],
  card: MONEY[state].card,
  following: state === "trader" ? ["rio"] : [],
  copying: {},
  handledCopies: [],
  sharing: null,
  resolved: {},
  perpsReady: state === "trader",
  phraseChecked: false,
  noticeTypes: { incoming: true, position: true, resolved: true, copy: true },
  day,
});

const seedPersonas = (): Record<UserState, Persona> => ({
  new: initialPersona("new"),
  holder: initialPersona("holder"),
  trader: initialPersona("trader"),
});

/** The sample transaction in flight plays again each time the demo user is opened, as it always has. */
const replaySample = (state: UserState, p: Persona): Persona => {
  const sample = samplePending(state);
  if (sample.length === 0) return p;
  const ids = sample.map((x) => x.id);
  return { ...p, ledger: p.ledger.filter((e) => !ids.includes(e.id)), pending: [...p.pending.filter((x) => !x.sample), ...sample] };
};

// ---------- App ----------

export type Settings = {
  /** A second currency under the balance. Dollars stay the main one. */
  alsoShow: "none" | "EUR" | "GBP";
  networksOff: string[];
  /** Off means the plain default buttons and no picks. */
  personalize: boolean;
  faceUnlock: boolean;
  lockAfter: "now" | "5" | "30";
  sharePerformance: boolean;
  shareUsage: boolean;
};
const SETTINGS: Settings = { alsoShow: "none", networksOff: [], personalize: true, faceUnlock: true, lockAfter: "30", sharePerformance: false, shareUsage: false };

type AppState = {
  /** False until saved state has loaded in the browser. Screens show skeletons, never a guess. */
  hydrated: boolean;
  userState: UserState;
  personas: Record<UserState, Persona>;
  privacyMode: boolean;
  /** The 4 shortcuts shown on Home, per user state. Seeded from the defaults in SPEC.md. */
  pinnedShortcuts: Record<UserState, ActionId[]>;
  /** Action use counts per user state. Counting never reorders the row: shortcuts never change mid-session. */
  usage: Record<UserState, UsageCounts>;
  /** Suggestion type -> time it was dismissed with "Not now". */
  dismissedSuggestions: Record<string, number>;
  settings: Settings;
  setSettings: (s: Partial<Settings>) => void;
  locked: boolean;
  setLocked: (v: boolean) => void;

  /** Demo only: compare against the current Home. */
  showBefore: boolean;
  /** Demo only: which bottom bar to show. */
  navVersion: NavVersion;
  setNavVersion: (v: NavVersion) => void;

  /** Demo only: phone or extension. */
  device: Device;
  setDevice: (d: Device) => void;
  /** Extension only, not saved: opened out to a full page. */
  extensionFull: boolean;
  setExtensionFull: (v: boolean) => void;
  siteAsk: SiteAsk | null;
  setSiteAsk: (a: SiteAsk | null) => void;

  /** Demo only: what is going wrong, if anything. Not saved. */
  condition: Condition;
  setCondition: (c: Condition) => void;
  /** "Try again": show loading briefly, then recover. */
  retryCondition: () => void;

  setUserState: (s: UserState) => void;
  /** Demo controls: start the Trader over, steady or with things to fix. */
  setTraderDay: (day: TraderDay) => void;
  /** Demo controls: start the New user over with an empty wallet. */
  restartNew: () => void;
  /** Change the current user. */
  patch: (change: Partial<Persona> | ((p: Persona) => Partial<Persona>)) => void;
  togglePrivacy: () => void;
  /** Add to the row; when full, replace the least used shortcut. Only an explicit Pin changes the row. */
  pinShortcut: (id: ActionId) => PinResult;
  setShortcuts: (ids: ActionId[]) => void;
  recordUse: (id: ActionId) => void;
  resetDemo: () => void;
  dismissSuggestion: (type: string) => void;
  isSuggestionMuted: (type: string) => boolean;
  unmuteSuggestion: (type: string) => void;
  /** Demo controls: show this suggestion rule on Home whether or not it fires. Not saved. */
  forcedSuggestion: string | null;
  forceSuggestion: (id: string | null) => void;

  /** Send something on its way. Returns its id, which is also the receipt's id. */
  startTx: (draft: TxDraft) => string;
  /** Record something that needs no network, like disconnecting a site. */
  record: (draft: Omit<TxDraft, "label">) => string;
  /** Called by PendingTxDriver. */
  beginPending: (state: UserState, id: string) => void;
  settlePending: (state: UserState, id: string) => void;
  clearPending: (state: UserState, id: string) => void;
  speedUp: (id: string, extra: { usd: number; effects: Effect[] } | null) => void;
  cancelPending: (id: string) => void;

  /** Notification ids the user has opened the sheet on. Clears the bell count. */
  seenNotifications: string[];
  /** The incident message the person closed on Home. A different message shows again. */
  closedIncident: string | null;
  closeIncident: (message: string) => void;
  markNotificationsSeen: (ids: string[]) => void;
  setShowBefore: (v: boolean) => void;
};

const uid = () => crypto.randomUUID();

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      const edit = (state: UserState, fn: (p: Persona) => Partial<Persona>) =>
        set((s) => ({ personas: { ...s.personas, [state]: { ...s.personas[state], ...fn(s.personas[state]) } } }));
      const editPending = (state: UserState, id: string, change: Partial<PendingTx>) =>
        edit(state, (p) => ({ pending: p.pending.map((x) => (x.id === id ? { ...x, ...change } : x)) }));

      return {
        hydrated: false,
        userState: "holder",
        personas: seedPersonas(),
        privacyMode: false,
        pinnedShortcuts: seedShortcuts(),
        usage: seedUsage(),
        dismissedSuggestions: {},
        settings: SETTINGS,
        setSettings: (c) => set((s) => ({ settings: { ...s.settings, ...c } })),
        locked: false,
        setLocked: (locked) => set({ locked }),
        showBefore: false,
        navVersion: "proposed",
        // The Before view has its own bar, so picking a bar always leaves it.
        setNavVersion: (navVersion) => set({ navVersion, showBefore: false }),

        device: "mobile",
        setDevice: (device) => set({ device, extensionFull: false, siteAsk: null }),
        extensionFull: false,
        setExtensionFull: (extensionFull) => set({ extensionFull }),
        siteAsk: null,
        setSiteAsk: (siteAsk) => set({ siteAsk }),

        condition: "normal",
        setCondition: (condition) => set({ condition, showBefore: false }),
        retryCondition: () => {
          set({ condition: "loading" });
          setTimeout(() => {
            if (get().condition === "loading") set({ condition: "normal" });
          }, 900);
        },

        setUserState: (userState) => {
          edit(userState, (p) => replaySample(userState, p));
          set({ userState });
        },
        setTraderDay: (day) =>
          set((s) => ({
            personas: { ...s.personas, trader: initialPersona("trader", day) },
            // The Trader's sample notices are new again. Everyone else's stay as they were.
            seenNotifications: s.seenNotifications.filter((id) => !id.startsWith("n-t-")),
          })),
        restartNew: () => set((s) => ({ userState: "new", personas: { ...s.personas, new: initialPersona("new") } })),
        patch: (change) => edit(get().userState, (p) => (typeof change === "function" ? change(p) : change)),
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
        setShortcuts: (ids) => set((s) => ({ pinnedShortcuts: { ...s.pinnedShortcuts, [s.userState]: ids } })),
        recordUse: (id) =>
          set((s) => {
            const u = s.usage[s.userState];
            return { usage: { ...s.usage, [s.userState]: { ...u, [id]: (u[id] ?? 0) + 1 } } };
          }),
        resetDemo: () =>
          set({
            personas: seedPersonas(),
            pinnedShortcuts: seedShortcuts(),
            usage: seedUsage(),
            dismissedSuggestions: {},
            settings: SETTINGS,
            navVersion: "proposed",
            privacyMode: false,
            forcedSuggestion: null,
            seenNotifications: [],
            closedIncident: null,
            condition: "normal",
            locked: false,
            siteAsk: null,
          }),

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

        startTx: (draft) => {
          const id = uid();
          edit(get().userState, (p) => ({
            pending: [
              { ...draft, id, accountId: p.accountId, createdAt: Date.now(), startedAt: draft.startOnHome ? null : Date.now(), status: "pending", resolveAfterMs: draft.resolveAfterMs ?? DEFAULT_RESOLVE_MS },
              ...p.pending,
            ],
          }));
          return id;
        },
        record: ({ effects, tx, notice }) => {
          const id = uid();
          edit(get().userState, (p) => ({ ledger: [{ id, accountId: p.accountId, at: Date.now(), effects, tx, notice }, ...p.ledger] }));
          return id;
        },
        beginPending: (state, id) => editPending(state, id, { startedAt: Date.now() }),
        settlePending: (state, id) =>
          edit(state, (p) => {
            const x = p.pending.find((t) => t.id === id);
            if (!x || x.status === "confirmed") return {};
            const at = Date.now();
            return {
              ledger: [{ id, accountId: x.accountId, at, effects: x.effects, tx: x.tx, notice: x.notice }, ...p.ledger],
              pending: p.pending.map((t) => (t.id === id ? { ...t, status: "confirmed", confirmedAt: at } : t)),
            };
          }),
        clearPending: (state, id) => edit(state, (p) => ({ pending: p.pending.filter((x) => x.id !== id) })),
        speedUp: (id, extra) => {
          const x = get().personas[get().userState].pending.find((t) => t.id === id);
          if (!x || x.fast) return;
          editPending(get().userState, id, {
            fast: true,
            startOnHome: false,
            startedAt: Date.now(),
            resolveAfterMs: 1_200,
            effects: [...x.effects, ...(extra?.effects ?? [])],
            tx: { ...x.tx, feeUsd: Math.round(((x.tx.feeUsd ?? 0) + (extra?.usd ?? 0)) * 100) / 100 },
          });
        },
        cancelPending: (id) =>
          edit(get().userState, (p) => {
            const x = p.pending.find((t) => t.id === id);
            if (!x || x.status === "confirmed") return {};
            const tx: LedgerEntry["tx"] = { ...x.tx, canceled: true, feeUsd: 0, next: undefined, why: "You canceled it before it went through. Nothing left your wallet." };
            return {
              pending: p.pending.filter((t) => t.id !== id),
              ledger: [{ id, accountId: x.accountId, at: Date.now(), effects: x.cancelEffects ?? [], tx }, ...p.ledger],
            };
          }),

        closedIncident: null,
        closeIncident: (closedIncident) => set({ closedIncident }),
        seenNotifications: [],
        markNotificationsSeen: (ids) => set((s) => ({ seenNotifications: Array.from(new Set([...s.seenNotifications, ...ids])) })),
        setShowBefore: (showBefore) => set({ showBefore }),
      };
    },
    {
      // Demo state survives reloads and direct links. "Not now" mutes need this to last 14 days.
      name: "home-prototype",
      version: 2,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        userState: s.userState,
        personas: s.personas,
        privacyMode: s.privacyMode,
        pinnedShortcuts: s.pinnedShortcuts,
        usage: s.usage,
        dismissedSuggestions: s.dismissedSuggestions,
        settings: s.settings,
        showBefore: s.showBefore,
        navVersion: s.navVersion,
        device: s.device,
        seenNotifications: s.seenNotifications,
        closedIncident: s.closedIncident,
      }),
      // Version 1 kept a single first move instead of a ledger. Start those over.
      migrate: () => ({}) as never,
      // Fill in anything a saved user is missing, so an older save never breaks a screen.
      merge: (saved, current) => {
        const s = (saved ?? {}) as Partial<AppState>;
        const personas = seedPersonas();
        for (const k of ["new", "holder", "trader"] as const) {
          const old = s.personas?.[k];
          // A Trader saved before there were two days mixes them up, so that one starts over.
          if (k === "trader" && !old?.day) continue;
          personas[k] = replaySample(k, { ...personas[k], ...old });
        }
        return { ...current, ...s, personas, settings: { ...SETTINGS, ...s.settings } };
      },
      // Rehydrate after mount (see StoreHydrator) so server and first client render match.
      skipHydration: true,
      onRehydrateStorage: () => () => useAppStore.setState({ hydrated: true }),
    },
  ),
);

/** Read something about the current demo user. */
export const usePersona = <T,>(pick: (p: Persona) => T): T => useAppStore((s) => pick(s.personas[s.userState]));
