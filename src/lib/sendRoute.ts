import type { NetworkHolding, Token } from "@/data/mock";
import { BRIDGE_FEE_USD, networkById } from "@/lib/networks";

/**
 * Mock routing for a cross-network send. The wallet picks the route; the user
 * only chooses how much, to whom, and on which network the recipient gets it.
 *
 * Rule: use what is already on the destination network first, then bridge the
 * rest from the other networks, largest first.
 */

export type RouteStep =
  | { kind: "use"; network: string; amount: number }
  | { kind: "bridge"; from: string; to: string; amount: number }
  | { kind: "send"; network: string; amount: number };

export type SendQuote = {
  amount: number;
  toNetwork: string;
  steps: RouteStep[];
  bridges: number;
  /** Network that charges the fee: where the tokens leave from. */
  feeNetwork: string;
  /** One all-in fee in USD: the send plus any moves between networks. */
  feeUsd: number;
};

/** Token amount held on each network, as numbers. */
export const networkAmounts = (t: Token): (NetworkHolding & { qty: number })[] =>
  (t.networks ?? []).map((n) => ({ ...n, qty: n.qty ?? parseFloat(n.amount) }));

export function totalQty(t: Token): number {
  return networkAmounts(t).reduce((a, n) => a + n.qty, 0);
}

/** USD per token, from the holdings themselves. */
export function unitPrice(t: Token): number {
  const q = totalQty(t);
  return q > 0 ? t.valueUsd / q : 0;
}

/** Decimals to show for a token amount: more for pricey tokens. */
export const decimalsFor = (t: Token) => (unitPrice(t) >= 100 ? 5 : 2);

export function formatQty(n: number, t: Token): string {
  const d = decimalsFor(t);
  return `${n.toFixed(d).replace(/\.?0+$/, "") || "0"} ${t.ticker}`;
}

export function quoteSend(t: Token, amount: number, toNetwork: string): SendQuote {
  const holdings = networkAmounts(t);
  const eps = 1e-9;
  const steps: RouteStep[] = [];
  let left = amount;

  const local = holdings.find((h) => h.network === toNetwork);
  if (local && local.qty > eps && left > eps) {
    const use = Math.min(local.qty, left);
    steps.push({ kind: "use", network: toNetwork, amount: use });
    left -= use;
  }
  const others = holdings.filter((h) => h.network !== toNetwork).sort((a, b) => b.qty - a.qty);
  for (const h of others) {
    if (left <= eps) break;
    const take = Math.min(h.qty, left);
    steps.push({ kind: "bridge", from: h.network, to: toNetwork, amount: take });
    left -= take;
  }
  steps.push({ kind: "send", network: toNetwork, amount });

  const bridges = steps.filter((s) => s.kind === "bridge").length;
  const first = steps[0];
  const feeNetwork = first.kind === "bridge" ? first.from : first.network;
  const feeUsd = Math.round((networkById(toNetwork).feeUsd + bridges * BRIDGE_FEE_USD) * 100) / 100;
  return { amount, toNetwork, steps, bridges, feeNetwork, feeUsd };
}

/** Largest amount you can send to a network if the token pays its own fee. */
export function maxSendable(t: Token, toNetwork: string): number {
  const total = totalQty(t);
  const price = unitPrice(t);
  const fee = price > 0 ? quoteSend(t, total, toNetwork).feeUsd / price : 0;
  const f = 10 ** decimalsFor(t);
  return Math.max(0, Math.floor((total - fee) * f) / f);
}
