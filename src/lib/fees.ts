import type { Token } from "@/data/mock";
import type { Effect } from "@/lib/ledger";
import { marketBySymbol } from "@/lib/market";
import { networkById } from "@/lib/networks";
import { smallUsd } from "@/lib/format";

/**
 * Who pays the network fee. Every network charges in its own token. When that
 * token is missing, the app takes the fee from the token being moved instead,
 * already selected, and says so in one line.
 */

const EPS = 1e-9;

export const qtyOf = (t: Token | undefined, network?: string) =>
  (t?.networks ?? []).filter((n) => !network || n.network === network).reduce((a, n) => a + (n.qty ?? parseFloat(n.amount)), 0);

export type FeeOption = { symbol: string; ticker: string; qty: number; label: string };

export type FeePlan = {
  usd: number;
  network: string;
  /** Null only when nothing in the wallet can cover it. */
  pay: FeeOption | null;
  options: FeeOption[];
  /** What the receipt says about it. */
  why: string;
};

/**
 * `spending` is what the person is moving, so the fee never eats into it twice.
 * `chosen` is their pick from the Change sheet.
 */
export function planFee(tokens: Token[], network: string, usd: number, spending: { symbol: string; qty: number } | null, chosen?: string | null): FeePlan {
  const net = networkById(network);
  const left = (t: Token) => qtyOf(t) - (spending?.symbol === t.symbol ? spending.qty : 0);
  const need = (symbol: string) => usd / (marketBySymbol(symbol)?.priceUsd ?? 1);
  const option = (t: Token, label: string): FeeOption => ({ symbol: t.symbol, ticker: t.ticker, qty: need(t.symbol), label });

  const native = tokens.find((t) => t.symbol === net.feeSymbol);
  const nativeHere = qtyOf(native, network);
  const nativeOk = !!native && nativeHere + EPS >= need(native.symbol) && left(native) + EPS >= need(native.symbol);
  const spent = spending ? tokens.find((t) => t.symbol === spending.symbol) : undefined;

  const options: FeeOption[] = [];
  if (native && nativeOk) options.push(option(native, `The usual fee token on ${network}`));
  if (spent && !options.some((o) => o.symbol === spent.symbol)) options.push(option(spent, "What you're moving"));
  for (const t of tokens)
    if (!options.some((o) => o.symbol === t.symbol) && left(t) + EPS >= need(t.symbol)) options.push(option(t, `From your ${t.ticker} balance`));

  const pay = options.find((o) => o.symbol === chosen) ?? options[0] ?? null;
  const why = !pay
    ? ""
    : pay.symbol === net.feeSymbol && nativeOk
      ? `${network} charges its fee in ${net.feeTicker}, so ${smallUsd(usd)} came from your ${net.feeTicker}.`
      : `${network} charges its fee in ${net.feeTicker}. ${nativeOk ? "You chose" : nativeHere > 0 ? "You didn't have enough" : "You had none"}${nativeOk ? ` to pay with ${pay.ticker} instead, so` : ", so"} we took ${smallUsd(usd)} from your ${pay.ticker}.`;
  return { usd, network, pay, options, why };
}

/** Take an amount from a token: the preferred network first, then the largest. */
export function takeFrom(t: Token, qty: number, prefer?: string): { network: string; qty: number }[] {
  const nets = [...(t.networks ?? [])]
    .map((n) => ({ network: n.network, qty: n.qty ?? parseFloat(n.amount) }))
    .sort((a, b) => Number(b.network === prefer) - Number(a.network === prefer) || b.qty - a.qty);
  const out: { network: string; qty: number }[] = [];
  let left = qty;
  for (const n of nets) {
    if (left <= EPS) break;
    const q = Math.min(n.qty, left);
    if (q > EPS) out.push({ network: n.network, qty: q });
    left -= q;
  }
  return out;
}

export const leave = (symbol: string, parts: { network: string; qty: number }[]): Effect[] =>
  parts.map((p) => ({ t: "token", symbol, network: p.network, qty: -p.qty }));

/** Spending an amount plus the fee, as ledger effects. */
export function spendEffects(tokens: Token[], symbol: string, qty: number, fee: FeePlan, prefer?: string): Effect[] {
  const t = tokens.find((x) => x.symbol === symbol)!;
  if (fee.pay?.symbol === symbol) return leave(symbol, takeFrom(t, qty + fee.pay.qty, prefer));
  const payer = tokens.find((x) => x.symbol === fee.pay?.symbol);
  return [...leave(symbol, takeFrom(t, qty, prefer)), ...(payer && fee.pay ? leave(payer.symbol, takeFrom(payer, fee.pay.qty, fee.network)) : [])];
}

/** The most that can be moved once the fee is set aside. */
export function maxAfterFee(t: Token, fee: FeePlan) {
  const total = qtyOf(t);
  return Math.max(0, fee.pay?.symbol === t.symbol ? total - fee.pay.qty : total);
}

/** Cut to a sensible number of decimals, never rounding up past what someone has. */
export function floorQty(qty: number, priceUsd: number) {
  const d = priceUsd >= 1000 ? 6 : priceUsd >= 10 ? 4 : 2;
  const f = 10 ** (qty > 0 && qty < 10 ** -d ? 8 : d);
  return Math.floor(qty * f + 1e-6) / f;
}

/** The most of a token that can be moved on a network once its fee is set aside. Exact, not rounded. */
export function mostMovable(tokens: Token[], t: Token, network: string, usd: number, chosen?: string | null) {
  return maxAfterFee(t, planFee(tokens, network, usd, { symbol: t.symbol, qty: qtyOf(t) }, chosen === t.symbol ? chosen : null));
}

/** What to type into an amount box for this quantity. */
export const amountText = (qty: number, priceUsd: number) => String(floorQty(qty, priceUsd)).replace(/e-\d+$/, "");
