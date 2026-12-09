"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { MOCK, type MockAccount, type UserState } from "@/data/mock";
import { useAppStore } from "@/lib/store";
import { accountFromFirstMove, type FirstMove } from "@/lib/firstMove";

/**
 * Fake balance service. The one place screens get money numbers from.
 *
 * Every total is derived from line items (tokens, predictions, perps account),
 * so Home, the token drawer and any other screen always agree. Results are
 * cached per user state; the first read and every refresh take 600ms.
 */

export const LOAD_MS = 600;

export type Portfolio = MockAccount & {
  userState: UserState;
  totals: {
    totalUsd: number;
    tokensUsd: number;
    predictionsUsd: number;
    perpsUsd: number;
    /** Sum of P&L on open predictions and perps. */
    openPnlUsd: number;
  };
  /** When the fake fetch finished. 0 for totals computed without a fetch. */
  loadedAt: number;
  /** For a first-move portfolio: which first move it was built from. */
  firstMoveAt?: number;
};

/** Cache key: a persona, or "first" for the account a New user's first move produced. */
export type PortfolioKey = UserState | "first";

// Work in cents so sums never drift (0.1 + 0.2 problems).
const cents = (n: number) => Math.round(n * 100);
const sum = (xs: number[]) => xs.reduce((a, n) => a + cents(n), 0) / 100;

export function derivePortfolio(userState: UserState): Portfolio {
  return deriveFrom(MOCK[userState], userState, true);
}

/** Totals for the account a first move produced. Shown with the Holder layout. */
export function deriveFirstMove(move: FirstMove): Portfolio {
  return { ...deriveFrom(accountFromFirstMove(move), "holder", false), firstMoveAt: move.at };
}

function deriveFrom(a: MockAccount, userState: UserState, check: boolean): Portfolio {
  const tokensUsd = sum(a.tokens.map((t) => t.valueUsd));
  const predictionsUsd = sum(a.predictions.map((p) => p.valueUsd));
  const perpsUsd = a.perps?.equityUsd ?? 0;
  const totalUsd = sum([tokensUsd, predictionsUsd, perpsUsd]);
  const openPnlUsd = sum([
    ...a.predictions.map((p) => p.pnlUsd),
    ...(a.perps?.positions.map((p) => p.pnlUsd) ?? []),
  ]);

  if (check && process.env.NODE_ENV !== "production")
    checkMock(userState, a, { totalUsd, tokensUsd, openPnlUsd });

  return {
    ...a,
    // Largest holdings first, on every screen.
    tokens: [...a.tokens].sort((x, y) => y.valueUsd - x.valueUsd),
    userState,
    totals: { totalUsd, tokensUsd, predictionsUsd, perpsUsd, openPnlUsd },
    loadedAt: 0,
  };
}

/** Dev guard: the derived totals must equal the figures in the brief. */
function checkMock(
  state: UserState,
  a: MockAccount,
  d: { totalUsd: number; tokensUsd: number; openPnlUsd: number },
) {
  const fail = (what: string, got: number, want: number) =>
    console.error(`[mock:${state}] ${what} is ${got}, expected ${want}`);
  if (cents(d.totalUsd) !== cents(a.stated.totalUsd)) fail("total", d.totalUsd, a.stated.totalUsd);
  if (cents(d.tokensUsd) !== cents(a.stated.tokensUsd)) fail("tokens", d.tokensUsd, a.stated.tokensUsd);
  if (a.stated.openPnlUsd !== undefined && cents(d.openPnlUsd) !== cents(a.stated.openPnlUsd))
    fail("open P&L", d.openPnlUsd, a.stated.openPnlUsd);
  for (const t of a.tokens) {
    if (t.networks && cents(sum(t.networks.map((n) => n.valueUsd))) !== cents(t.valueUsd))
      fail(`${t.ticker} networks`, sum(t.networks.map((n) => n.valueUsd)), t.valueUsd);
  }
}

export function fetchPortfolio(userState: UserState): Promise<Portfolio> {
  return new Promise((resolve) => setTimeout(() => resolve({ ...derivePortfolio(userState), loadedAt: Date.now() }), LOAD_MS));
}

const ALL_STATES: UserState[] = ["new", "holder", "trader"];

type BalanceStore = {
  portfolios: Partial<Record<PortfolioKey, Portfolio>>;
  loading: Partial<Record<PortfolioKey, boolean>>;
  /** First load fetches every persona at once, so Demo controls can switch instantly. */
  loadAll: () => Promise<void>;
  /** Pull to refresh: re-fetch one portfolio, keeping its data on screen meanwhile. */
  refresh: (key: PortfolioKey) => Promise<void>;
  /** Right after onboarding: the purchase just happened, so show it with no loading state. */
  primeFirstMove: (move: FirstMove) => void;
};

const fetchKey = (key: PortfolioKey): Promise<Portfolio | null> => {
  if (key !== "first") return fetchPortfolio(key);
  const move = useAppStore.getState().firstMove;
  if (!move) return Promise.resolve(null);
  return new Promise((resolve) =>
    setTimeout(() => resolve({ ...deriveFirstMove(move), loadedAt: Date.now() }), LOAD_MS),
  );
};

export const useBalanceStore = create<BalanceStore>()((set, get) => ({
  portfolios: {},
  loading: {},
  loadAll: async () => {
    const { portfolios, loading } = get();
    const todo = ALL_STATES.filter((st) => !portfolios[st] && !loading[st]);
    if (todo.length === 0) return;
    set((s) => ({ loading: { ...s.loading, ...Object.fromEntries(todo.map((st) => [st, true])) } }));
    const results = await Promise.all(todo.map(fetchPortfolio));
    set((s) => ({
      portfolios: { ...s.portfolios, ...Object.fromEntries(results.map((p) => [p.userState, p])) },
      loading: { ...s.loading, ...Object.fromEntries(todo.map((st) => [st, false])) },
    }));
  },
  refresh: async (key) => {
    if (get().loading[key]) return;
    set((s) => ({ loading: { ...s.loading, [key]: true } }));
    const p = await fetchKey(key);
    set((s) => ({
      portfolios: p ? { ...s.portfolios, [key]: p } : s.portfolios,
      loading: { ...s.loading, [key]: false },
    }));
  },
  primeFirstMove: (move) =>
    set((s) => ({
      portfolios: { ...s.portfolios, first: { ...deriveFirstMove(move), loadedAt: Date.now() } },
    })),
}));

/**
 * Read the current user's portfolio.
 * `data` is null until the first load finishes: render skeletons, never $0.
 * After that, switching user state is instant (all personas are cached).
 * On refresh the previous data stays on screen while `refreshing` is true.
 */
export function usePortfolio() {
  const userState = useAppStore((s) => s.userState);
  const firstMoveAt = useAppStore((s) => s.firstMove?.at);
  const key: PortfolioKey = userState === "holder" && firstMoveAt ? "first" : userState;
  const cached = useBalanceStore((s) => s.portfolios[key] ?? null);
  // A first-move portfolio from an older first move is stale.
  const data = key === "first" && cached?.firstMoveAt !== firstMoveAt ? null : cached;
  const busy = useBalanceStore((s) => !!s.loading[key]);
  const loadAll = useBalanceStore((s) => s.loadAll);
  const refresh = useBalanceStore((s) => s.refresh);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // After a reload the first-move portfolio is not cached yet: fetch it.
  const needFirst = key === "first" && data === null;
  useEffect(() => {
    if (needFirst) refresh("first");
  }, [needFirst, refresh]);

  return {
    data,
    loading: data === null,
    refreshing: busy && data !== null,
    refresh: () => refresh(key),
  };
}

/** "Updated just now", "Updated 12s ago", "Updated 3 min ago". Ticks every second. */
export function useFreshness(loadedAt: number | undefined) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, 1000);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(id);
      clearTimeout(first);
    };
  }, []);
  if (!loadedAt || !now) return "Updated just now";
  const secs = Math.max(0, Math.floor((now - loadedAt) / 1000));
  if (secs < 5) return "Updated just now";
  if (secs < 60) return `Updated ${secs}s ago`;
  return `Updated ${Math.floor(secs / 60)} min ago`;
}
