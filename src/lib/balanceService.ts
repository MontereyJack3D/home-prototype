"use client";

import { useEffect, useMemo, useState } from "react";
import { create } from "zustand";
import { sampleAccounts, EMPTY_ACCOUNT, MONEY, type AccountSeed } from "@/data/accounts";
import { LIVE, liveWhat, TRADERS } from "@/data/explore";
import { DEFAULT_SIGNALS, type MockAccount, type Notice, type Perp, type TraderDay, type Transaction, type UserState } from "@/data/mock";
import { applyPerps, applyPredictions, applyTokens, entryToTx, spendable, type Collectible, type Effect, type LedgerEntry } from "@/lib/ledger";
import { formatTokenQty, marketBySymbol } from "@/lib/market";
import { initialPersona, useAppStore, type Persona } from "@/lib/store";
import { MUSD_BASE_APY } from "@/lib/firstMove";

/**
 * Fake balance service. The one place screens get money numbers from.
 *
 * Sample data plus the ledger (lib/ledger.ts) gives the current line items, and
 * every total is derived from those, so all screens agree. The first read and
 * every refresh take 600ms; confirmed changes show at once.
 */

export const LOAD_MS = 600;

export type PerpsAccount = { cashUsd: number; equityUsd: number; positions: Perp[] };

export type AccountSummary = { id: string; name: string; address: string; totalUsd: number; current: boolean };

export type Portfolio = Omit<MockAccount, "perps" | "transactions" | "pendingTx" | "notifications"> & {
  notifications: (Notice & { at: number })[];
  userState: UserState;
  accountId: string;
  address: string;
  perps: PerpsAccount | null;
  transactions: (Transaction & { at: number })[];
  collectibles: Collectible[];
  /** Tokens and collectibles the person hid. Not counted in any total. */
  hidden: { id: string; ticker: string; name: string }[];
  /** Nothing has happened in this wallet yet: Home shows the first-session layout. */
  fresh: boolean;
  /** The person started with an empty wallet in this demo. Keeps growth suggestions quiet. */
  firstSession: boolean;
  totals: {
    totalUsd: number;
    tokensUsd: number;
    predictionsUsd: number;
    perpsUsd: number;
    /** Sum of P&L on open predictions and perps. */
    openPnlUsd: number;
  };
  accounts: AccountSummary[];
  money: { balanceUsd: number; earnedMonthUsd: number; weeks: number[]; apyPct: number };
  /** Every account plus the Money account, which is counted once. */
  allUsd: number;
  loadedAt: number;
};

// Work in cents so sums never drift (0.1 + 0.2 problems).
const cents = (n: number) => Math.round(n * 100);
const sum = (xs: number[]) => xs.reduce((a, n) => a + cents(n), 0) / 100;

export const accountSeeds = (state: UserState, p: Persona): AccountSeed[] => [
  ...sampleAccounts(state, p.day),
  ...p.extraAccounts.map((a) => ({ ...a, base: EMPTY_ACCOUNT })),
];

const nameOf = (p: Persona, a: AccountSeed) => p.accountNames[a.id] ?? a.name;

function lineItems(a: AccountSeed, p: Persona, extra: { accountId: string; effects: Effect[] }[] = []) {
  // The ledger is newest first. Changes apply in the order they happened.
  const all = [...[...p.ledger].reverse(), ...extra].flatMap((e) => e.effects.map((x) => ({ x, account: x.t === "token" && x.account ? x.account : e.accountId })));
  const mine = all.filter((e) => e.account === a.id).map((e) => e.x);
  const perpsBase = a.base.perps
    ? { cashUsd: a.base.perps.equityUsd - sum(a.base.perps.positions.map((x) => x.marginUsd + x.pnlUsd)), positions: a.base.perps.positions }
    : null;
  const tokens = applyTokens(a.base.tokens, mine.filter((e) => e.t === "token"));
  const predictions = applyPredictions(a.base.predictions, mine);
  const perps = applyPerps(perpsBase, mine);
  const perpsUsd = perps ? sum([perps.cashUsd, ...perps.positions.map((x) => x.marginUsd + x.pnlUsd)]) : 0;
  const collectibles = mine.flatMap((e) => (e.t === "collectible" ? [e.item] : []));
  const hidden = [...tokens.map((t) => ({ id: t.symbol, ticker: t.ticker, name: t.name })), ...collectibles.map((c) => ({ id: c.id, ticker: "NFT", name: c.name }))].filter((x) => p.hiddenTokens.includes(x.id));
  return { tokens: tokens.filter((t) => !p.hiddenTokens.includes(t.symbol)), predictions, perps, perpsUsd, collectibles: collectibles.filter((c) => !p.hiddenTokens.includes(c.id)), hidden };
}

export function moneyBalance(state: UserState, p: Persona, extra: { effects: Effect[] }[] = []) {
  return sum([MONEY[state].balanceUsd, ...[...p.ledger, ...extra].flatMap((e) => e.effects.map((x) => (x.t === "money" ? x.usd : 0)))]);
}

/** `inFlight` also takes off what pending transactions will spend, so nothing can be spent twice. */
export function derivePortfolio(state: UserState, p: Persona, loadedAt = 0, inFlight = false): Portfolio {
  const seeds = accountSeeds(state, p);
  const acct = seeds.find((a) => a.id === p.accountId) ?? seeds[0];
  const base = acct.base;
  const leaving = inFlight
    ? p.pending
        .filter((x) => x.status === "pending")
        .map((x) => ({ accountId: x.accountId, effects: x.effects.filter((e) => (e.t === "token" && e.qty < 0) || ((e.t === "money" || e.t === "perpsCash") && e.usd < 0)) }))
    : [];
  const items = lineItems(acct, p, leaving);
  const moneyUsd = moneyBalance(state, p, leaving);
  const others = seeds.map((a) => {
    const i = a === acct ? items : lineItems(a, p, leaving);
    return {
      id: a.id,
      name: nameOf(p, a),
      address: a.address,
      current: a === acct,
      totalUsd: sum([...i.tokens.map((t) => t.valueUsd), ...i.predictions.map((x) => x.valueUsd), i.perpsUsd]),
    };
  });

  let tokens = items.tokens;
  // With one account, Home is everything this person has, so Money shows there as a row.
  if (seeds.length === 1 && moneyUsd > 0)
    tokens = [...tokens, { symbol: "musd", ticker: "mUSD", name: "Digital dollar", valueUsd: moneyUsd, note: `Earning about ${MUSD_BASE_APY.toFixed(1)}% in Money`, inMoney: true }];

  const tokensUsd = sum(tokens.map((t) => t.valueUsd));
  const predictionsUsd = sum(items.predictions.map((x) => x.valueUsd));
  const totalUsd = sum([tokensUsd, predictionsUsd, items.perpsUsd]);
  const openPnlUsd = sum([...items.predictions.map((x) => x.pnlUsd), ...(items.perps?.positions.map((x) => x.pnlUsd) ?? [])]);

  const mineDone = p.ledger.filter((e) => e.accountId === acct.id);
  const started = p.ledger.some((e) => e.effects.some((x) => x.t !== "collectible" && !(x.t === "token" && x.qty === 0)));
  const change = base.stated.todayChangeUsd;
  const signals = { ...DEFAULT_SIGNALS, ...base.signals };

  return {
    ...base,
    userState: state,
    accountId: acct.id,
    accountName: nameOf(p, acct),
    address: acct.address,
    // Largest holdings first, on every screen.
    tokens: tokens.sort((x, y) => y.valueUsd - x.valueUsd),
    predictions: items.predictions,
    perps: items.perps && { ...items.perps, equityUsd: items.perpsUsd },
    collectibles: items.collectibles,
    hidden: items.hidden,
    transactions: [
      ...mineDone.map((e) => ({ ...entryToTx(e), at: e.at })),
      ...p.ledger.flatMap((e) => arrivedFromOwn(e, acct.id, seeds.find((a) => a.id === e.accountId), p)),
      ...base.transactions.map((t) => ({ ...t, at: loadedAt - t.minsAgo * 60_000 })),
    ].sort((x, y) => y.at - x.at),
    fresh: state === "new" && !started && items.tokens.length + items.collectibles.length + items.hidden.length === 0,
    firstSession: state === "new",
    stated: {
      ...base.stated,
      todayChangePct: mineDone.length && totalUsd > change ? (change / (totalUsd - change)) * 100 : base.stated.todayChangePct,
    },
    watchlist: p.watch.flatMap((s) => {
      const m = marketBySymbol(s);
      return m ? [{ ticker: m.ticker, priceUsd: m.priceUsd, changePct: m.changePct["1D"] }] : [];
    }),
    incident: seeds[0].base.incident,
    usage: seeds[0].base.usage,
    notifications: noticesFor(state, p, loadedAt),
    signals: {
      ...signals,
      recoveryPhraseBackedUp: true,
      riskyApprovals: p.sites.filter((x) => x.risky).map((x) => ({ spender: x.spender ?? "A site", token: x.token ?? "tokens" })),
      claimable: p.ledger.flatMap((e) => (e.accountId === acct.id && e.tx.kind === "payout" && e.tx.got?.usd ? [{ market: e.tx.title.replace("Won: ", ""), payoutUsd: e.tx.got.usd }] : [])),
      txCount: signals.txCount + mineDone.length,
      hasCard: !!p.card,
      postsTrades: !!p.sharing,
      stakesEth: tokens.some((t) => t.symbol === "eth" && t.networks?.some((n) => n.network === "Staked")),
    },
    checklist:
      state === "new"
        ? [
            { id: "backup", label: "Back up your wallet", done: true },
            { id: "fund", label: "Add funds", done: started },
            { id: "first-move", label: "Make your first move", done: started },
          ]
        : null,
    totals: { totalUsd, tokensUsd, predictionsUsd, perpsUsd: items.perpsUsd, openPnlUsd },
    accounts: others,
    money: { ...MONEY[state], balanceUsd: moneyUsd, apyPct: MUSD_BASE_APY },
    allUsd: sum([...others.map((a) => a.totalUsd), moneyUsd]),
    loadedAt,
  };
}

/** The other side of a move between two of your own accounts. */
function arrivedFromOwn(e: LedgerEntry, accountId: string, from: AccountSeed | undefined, p: Persona): (Transaction & { at: number })[] {
  const hit = e.effects.find((x) => x.t === "token" && x.account === accountId);
  const m = hit?.t === "token" ? marketBySymbol(hit.symbol) : undefined;
  if (!hit || hit.t !== "token" || !m || !from || e.accountId === accountId) return [];
  const usd = Math.round(hit.qty * m.priceUsd * 100) / 100;
  const name = nameOf(p, from);
  return [
    {
      id: `${e.id}-in`, kind: "receive", title: `Received ${m.ticker}`, detail: `From ${name} · ${hit.network}`, amountUsd: usd, direction: "in", minsAgo: 0, at: e.at,
      symbol: m.symbol, got: { label: formatTokenQty(hit.qty, m), usd, network: hit.network }, who: name, networks: [hit.network], feeUsd: 0, why: "A move between your own accounts. The fee was paid by the account that sent it.",
    },
  ];
}

/** Sample notices, plus one for anything that resolved or any copied trader who just traded. */
function noticesFor(state: UserState, p: Persona, loadedAt: number): (Notice & { at: number })[] {
  const done = p.ledger.flatMap((e) => (e.notice ? [{ id: `n-${e.id}`, ...e.notice, minsAgo: 0, at: e.at, unread: true }] : []));
  const copies = Object.entries(p.copying).flatMap(([id, c]) => {
    const trade = LIVE.find((l) => l.traderId === id);
    const t = TRADERS.find((x) => x.id === id);
    if (c.paused || !trade || !t || p.handledCopies.includes(trade.id)) return [];
    return [{ id: `n-copy-${trade.id}`, kind: "copy" as const, title: `${t.name} ${trade.verb.toLowerCase()} ${liveWhat(trade)}`, body: `Copy it with $${c.usd}, or skip it. Nothing happens until you approve.`, minsAgo: 0, at: c.since, unread: true, href: `/copy?trade=${trade.id}` }];
  });
  const base = sampleAccounts(state, p.day)[0].base;
  const seeded = base.notifications.map((n) => ({ ...n, at: loadedAt - n.minsAgo * 60_000 }));
  // Home already shows the incident, so it starts as read. It stays here once the banner is closed.
  const service = base.incident
    ? [{ id: `n-${base.incident.id}`, kind: "service" as const, title: base.incident.title, body: base.incident.message, minsAgo: base.incident.minsAgo, at: loadedAt - base.incident.minsAgo * 60_000, unread: false, href: "/position" }]
    : [];
  return [...done, ...copies, ...service, ...seeded].filter((n) => n.kind === "service" || p.noticeTypes[n.kind]).sort((a, b) => b.at - a.at);
}

/** The untouched sample account, for Demo controls and the review page. */
export const startingPortfolio = (state: UserState, day?: TraderDay) => derivePortfolio(state, initialPersona(state, day));

/** Dev guard, on the starting data only: derived totals must equal the figures in the brief. */
function checkMock(state: UserState, day: TraderDay) {
  const a = sampleAccounts(state, day)[0].base;
  const d = startingPortfolio(state, day);
  const check = (what: string, got: number, want: number) => {
    if (cents(got) !== cents(want)) console.error(`[mock:${state}] ${what} is ${got}, expected ${want}`);
  };
  check("total", d.totals.totalUsd, a.stated.totalUsd);
  check("tokens", d.totals.tokensUsd, a.stated.tokensUsd);
  if (a.stated.openPnlUsd !== undefined) check("open P&L", d.totals.openPnlUsd, a.stated.openPnlUsd);
  for (const t of a.tokens) if (t.networks) check(`${t.ticker} networks`, sum(t.networks.map((n) => n.valueUsd)), t.valueUsd);
}
const checked = new Set<UserState>();

type BalanceStore = {
  /** When each user's sample data finished loading. */
  loadedAt: Partial<Record<UserState, number>>;
  busy: boolean;
  /** Loads every user at once, so Demo controls can switch instantly. Also used by pull to refresh. */
  load: () => void;
};

export const useBalanceStore = create<BalanceStore>()((set, get) => ({
  loadedAt: {},
  busy: false,
  load: () => {
    if (get().busy) return;
    set({ busy: true });
    setTimeout(() => {
      const at = Date.now();
      set({ busy: false, loadedAt: { new: at, holder: at, trader: at } });
    }, LOAD_MS);
  },
}));

/**
 * Read the current account.
 * `data` is null until the first load finishes: render skeletons, never $0.
 * On refresh the previous data stays on screen while `refreshing` is true.
 */
export function usePortfolio() {
  const userState = useAppStore((s) => s.userState);
  const persona = useAppStore((s) => s.personas[s.userState]);
  const hydrated = useAppStore((s) => s.hydrated);
  const loadedAt = useBalanceStore((s) => s.loadedAt[userState]);
  const busy = useBalanceStore((s) => s.busy);
  const load = useBalanceStore((s) => s.load);

  useEffect(() => {
    if (loadedAt === undefined) load();
    if (process.env.NODE_ENV !== "production" && !checked.has(userState)) {
      checked.add(userState);
      checkMock(userState, "steady");
      if (userState === "trader") checkMock(userState, "attention");
    }
  }, [loadedAt, load, userState]);

  const ready = hydrated && loadedAt !== undefined;
  const data = useMemo(() => (ready ? derivePortfolio(userState, persona, loadedAt) : null), [ready, userState, persona, loadedAt]);
  return { data, loading: data === null, refreshing: busy && data !== null, refresh: load };
}

/** The current account's address. Needs no balances, so it works offline. Null until saved state has loaded. */
export function useAddress(): string | null {
  const userState = useAppStore((s) => s.userState);
  const persona = useAppStore((s) => s.personas[s.userState]);
  const hydrated = useAppStore((s) => s.hydrated);
  if (!hydrated) return null;
  const seeds = accountSeeds(userState, persona);
  return (seeds.find((a) => a.id === persona.accountId) ?? seeds[0]).address;
}

/** The same account with everything in flight already taken off. Every spending flow reads this. */
export function useSpendable(): Portfolio | null {
  const userState = useAppStore((s) => s.userState);
  const persona = useAppStore((s) => s.personas[s.userState]);
  const { data } = usePortfolio();
  const loadedAt = data?.loadedAt;
  return useMemo(() => {
    if (loadedAt === undefined) return null;
    const p = derivePortfolio(userState, persona, loadedAt, true);
    return { ...p, tokens: p.tokens.filter((t) => !t.inMoney && !t.unverified).map(spendable).filter((t) => t.valueUsd > 0).sort((a, b) => b.valueUsd - a.valueUsd) };
  }, [loadedAt, userState, persona]);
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
