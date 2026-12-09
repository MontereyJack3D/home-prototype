import type { NetworkHolding, Token } from "@/data/mock";

/**
 * Mock routing for a cross-network send. The wallet picks the route; the user
 * only chooses how much, to whom, and on which network the recipient gets it.
 *
 * Rule: use what is already on the destination network first, then bridge the
 * rest from the other networks, largest first.
 */

// Worst-case fees, in USD. Shown to the user as one all-in number.
const SEND_FEE_USD = 0.04; // final send on the destination network
const BRIDGE_FEE_USD = 0.12; // per bridge step, includes the source network fee
const PRICE_BUFFER = 0.05; // 5% headroom for price moves while it runs

export type RouteStep =
  | { kind: "use"; network: string; amount: number }
  | { kind: "bridge"; from: string; to: string; amount: number }
  | { kind: "send"; network: string; amount: number };

export type SendQuote = {
  amount: number;
  toNetwork: string;
  steps: RouteStep[];
  bridges: number;
  /** One all-in, worst-case fee in USD. */
  feeUsd: number;
  feeToken: number;
  /** Token amount plus worst-case fee does not exceed the balance. */
  affordable: boolean;
};

/** Token amount held on each network, as numbers. */
export const networkAmounts = (t: Token): (NetworkHolding & { qty: number })[] =>
  (t.networks ?? []).map((n) => ({ ...n, qty: parseFloat(n.amount) }));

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
  const price = unitPrice(t);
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
  const feeUsd = round2((SEND_FEE_USD + bridges * BRIDGE_FEE_USD) * (1 + PRICE_BUFFER));
  const feeToken = price > 0 ? feeUsd / price : 0;
  const total = totalQty(t);

  return {
    amount,
    toNetwork,
    steps,
    bridges,
    feeUsd,
    feeToken,
    affordable: amount > 0 && amount + feeToken <= total + eps,
  };
}

/** Largest amount you can send to a network after the worst-case fee. */
export function maxSendable(t: Token, toNetwork: string): number {
  const total = totalQty(t);
  const q = quoteSend(t, total, toNetwork);
  const d = decimalsFor(t);
  const f = 10 ** d;
  return Math.max(0, Math.floor((total - q.feeToken) * f) / f);
}

const round2 = (n: number) => Math.ceil(n * 100) / 100;
