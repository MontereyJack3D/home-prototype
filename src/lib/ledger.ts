import type { Notice, Perp, Prediction, Token, Transaction, TxDetails } from "@/data/mock";
import { predictionById, sideCents } from "@/data/explore";
import { formatAmount, marketBySymbol } from "@/lib/market";
import { isLocked } from "@/lib/networks";

/**
 * The ledger: every confirmed change made in this demo, per user. The balance
 * service applies it on top of the sample data, so every screen agrees.
 * A change is a list of small effects. Nothing else moves a balance.
 */

export type Collectible = { id: string; name: string; from: string; unverified?: boolean };

export type Effect =
  /** Token amount on one network. Negative leaves. `account` is only set for moves between own accounts. */
  | { t: "token"; symbol: string; network: string; qty: number; account?: string }
  | { t: "money"; usd: number }
  /** Adds shares, or removes them when negative. */
  | { t: "prediction"; marketId: string; side: "Yes" | "No"; shares: number; costUsd: number }
  | { t: "predictionClose"; id: string }
  /** Opens a position, or replaces the one with the same id. */
  | { t: "perp"; perp: Perp }
  | { t: "perpClose"; id: string }
  /** Free margin in the perps account. */
  | { t: "perpsCash"; usd: number }
  | { t: "collectible"; item: Collectible };

export type LedgerEntry = {
  id: string;
  accountId: string;
  at: number;
  effects: Effect[];
  tx: TxDetails;
  notice?: { kind: Notice["kind"]; title: string; body: string; href: string };
};

/** What a flow hands over when the person confirms. Becomes a ledger entry once it goes through. */
export type TxDraft = {
  /** Pending wording, e.g. "Sending 0.002 ETH". */
  label: string;
  effects: Effect[];
  tx: TxDetails;
  notice?: LedgerEntry["notice"];
  /** How long until it confirms. Defaults to 6s. */
  resolveAfterMs?: number;
  /** Start the countdown only once Home is on screen, so the pill is seen there. */
  startOnHome?: boolean;
  /** Position or market it changes. Blocks a second change until this one is done. */
  about?: string;
};

export type PendingTx = TxDraft & {
  id: string;
  accountId: string;
  createdAt: number;
  /** When the countdown began. Null while waiting for Home. */
  startedAt: number | null;
  status: "pending" | "confirmed";
  confirmedAt?: number;
  fast?: boolean;
  /** Already in the sample balance: confirming it changes nothing but Activity. */
  sample?: boolean;
  cancelEffects?: Effect[];
};

const cents = (n: number) => Math.round(n * 100) / 100;
const DUST_QTY_USD = 0.005;

type Net = { network: string; qty: number; valueUsd: number; amount?: string };

/** Sample tokens without a per-network split are on their default network. */
function netsOf(t: Token): Net[] {
  const m = marketBySymbol(t.symbol);
  if (t.networks) return t.networks.map((n) => ({ ...n, qty: n.qty ?? parseFloat(n.amount) }));
  return [{ network: m?.networks[0] ?? "Network A", qty: m ? t.valueUsd / m.priceUsd : 0, valueUsd: t.valueUsd }];
}

export function applyTokens(base: Token[], effects: Extract<Effect, { t: "token" }>[]): Token[] {
  const map = new Map<string, { token: Token; nets: Net[] }>();
  for (const t of base) map.set(t.symbol, { token: t, nets: netsOf(t) });

  for (const e of effects) {
    const m = marketBySymbol(e.symbol);
    if (!m) continue;
    let row = map.get(e.symbol);
    if (!row) {
      row = { token: { symbol: m.symbol, ticker: m.ticker, name: m.name, valueUsd: 0, unverified: m.unlisted }, nets: [] };
      map.set(e.symbol, row);
    }
    const net = row.nets.find((n) => n.network === e.network);
    if (net) {
      net.qty = Math.max(0, net.qty + e.qty);
      net.valueUsd = Math.max(0, cents(net.valueUsd + e.qty * m.priceUsd));
      net.amount = undefined;
    } else if (e.qty > 0) row.nets.push({ network: e.network, qty: e.qty, valueUsd: cents(e.qty * m.priceUsd) });
  }

  const touched = new Set(effects.map((e) => e.symbol));
  const out: Token[] = [];
  for (const { token, nets } of map.values()) {
    const m = marketBySymbol(token.symbol);
    const price = m?.priceUsd ?? 0;
    const live = token.unverified && !m ? nets : nets.filter((n) => !touched.has(token.symbol) || n.qty * price >= DUST_QTY_USD);
    // An imported token stays listed even at a balance of nothing.
    if (live.length === 0 && !effects.some((e) => e.symbol === token.symbol && e.qty === 0)) continue;
    out.push({
      ...token,
      valueUsd: cents(live.reduce((a, n) => a + n.valueUsd, 0)),
      assumedNetwork: !token.networks && !touched.has(token.symbol),
      networks: live.map((n) => ({
        network: n.network,
        qty: n.qty,
        valueUsd: n.valueUsd,
        amount: n.amount ?? formatAmount(n.qty, price),
      })),
    });
  }
  return out;
}

export function applyPredictions(base: Prediction[], effects: Effect[]): Prediction[] {
  let list = [...base];
  for (const e of effects) {
    if (e.t === "predictionClose") list = list.filter((p) => p.id !== e.id);
    if (e.t !== "prediction") continue;
    const m = predictionById(e.marketId);
    if (!m) continue;
    const pct = sideCents(m, e.side);
    const old = list.find((p) => p.marketId === e.marketId && p.side === e.side);
    const shares = (old ? sharesOf(old) : 0) + e.shares;
    const oldCost = old ? old.valueUsd - old.pnlUsd : 0;
    // Selling part of a position takes the same part of its cost.
    const cost = e.shares >= 0 ? oldCost + e.costUsd : old ? oldCost * Math.max(0, shares / sharesOf(old)) : 0;
    const valueUsd = cents(old && e.shares >= 0 ? old.valueUsd + (e.shares * pct) / 100 : (shares * pct) / 100);
    const next: Prediction = { id: old?.id ?? `p-${e.marketId}-${e.side}`, marketId: e.marketId, market: m.question, side: e.side, marketPct: pct, valueUsd, pnlUsd: cents(valueUsd - cost) };
    list = old ? list.map((p) => (p === old ? next : p)) : [...list, next];
    list = list.filter((p) => p.valueUsd >= 0.01);
  }
  return list;
}

export const sharesOf = (p: Prediction) => p.valueUsd / (p.marketPct / 100);

export function applyPerps(base: { cashUsd: number; positions: Perp[] } | null, effects: Effect[]) {
  let cashUsd = base?.cashUsd ?? 0;
  let positions = [...(base?.positions ?? [])];
  let used = !!base;
  for (const e of effects) {
    if (e.t === "perpsCash") {
      cashUsd = cents(cashUsd + e.usd);
      used = true;
    }
    if (e.t === "perpClose") positions = positions.filter((p) => p.id !== e.id);
    if (e.t === "perp") {
      used = true;
      positions = positions.some((p) => p.id === e.perp.id)
        ? positions.map((p) => (p.id === e.perp.id ? e.perp : p))
        : [...positions, e.perp];
    }
  }
  return used ? { cashUsd, positions } : null;
}

export const entryToTx = (e: LedgerEntry): Transaction => ({ ...e.tx, id: e.id, minsAgo: 0, at: e.at });

/** Tokens that can be moved right now: not staked, lent, or in the Money account. */
export const spendable = (t: Token): Token => {
  const networks = (t.networks ?? []).filter((n) => !isLocked(n.network));
  return { ...t, networks, valueUsd: cents(networks.reduce((a, n) => a + n.valueUsd, 0)) };
};
