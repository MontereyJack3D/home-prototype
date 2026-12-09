"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { MOCK, type MockAccount, type UserState } from "@/data/mock";
import { useAppStore } from "@/lib/store";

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
};

// Work in cents so sums never drift (0.1 + 0.2 problems).
const cents = (n: number) => Math.round(n * 100);
const sum = (xs: number[]) => xs.reduce((a, n) => a + cents(n), 0) / 100;

export function derivePortfolio(userState: UserState): Portfolio {
  const a = MOCK[userState];
  const tokensUsd = sum(a.tokens.map((t) => t.valueUsd));
  const predictionsUsd = sum(a.predictions.map((p) => p.valueUsd));
  const perpsUsd = a.perps?.equityUsd ?? 0;
  const totalUsd = sum([tokensUsd, predictionsUsd, perpsUsd]);
  const openPnlUsd = sum([
    ...a.predictions.map((p) => p.pnlUsd),
    ...(a.perps?.positions.map((p) => p.pnlUsd) ?? []),
  ]);

  if (process.env.NODE_ENV !== "production") checkMock(userState, a, { totalUsd, tokensUsd, openPnlUsd });

  return {
    ...a,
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

type BalanceStore = {
  portfolios: Partial<Record<UserState, Portfolio>>;
  loading: Partial<Record<UserState, boolean>>;
  load: (userState: UserState, opts?: { force?: boolean }) => Promise<void>;
};

const useBalanceStore = create<BalanceStore>()((set, get) => ({
  portfolios: {},
  loading: {},
  load: async (userState, opts) => {
    const { portfolios, loading } = get();
    if (loading[userState]) return;
    if (portfolios[userState] && !opts?.force) return;
    set((s) => ({ loading: { ...s.loading, [userState]: true } }));
    const p = await fetchPortfolio(userState);
    set((s) => ({
      portfolios: { ...s.portfolios, [userState]: p },
      loading: { ...s.loading, [userState]: false },
    }));
  },
}));

/**
 * Read the current user's portfolio.
 * `data` is null until the first load finishes: render skeletons, never $0.
 * On refresh the previous data stays on screen while `refreshing` is true.
 */
export function usePortfolio() {
  const userState = useAppStore((s) => s.userState);
  const data = useBalanceStore((s) => s.portfolios[userState] ?? null);
  const busy = useBalanceStore((s) => !!s.loading[userState]);
  const load = useBalanceStore((s) => s.load);

  useEffect(() => {
    load(userState);
  }, [load, userState]);

  return {
    data,
    loading: data === null,
    refreshing: busy && data !== null,
    refresh: () => load(userState, { force: true }),
  };
}
