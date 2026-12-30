import type { Perp } from "@/data/mock";
import type { Portfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";
import type { Effect } from "@/lib/ledger";
import { marketBySymbol } from "@/lib/market";
import { planPay, type PayPlan } from "@/lib/pay";

/**
 * Sample perps maths. A position closes by itself a little before its losses
 * reach what was put in, so nobody can lose more than that.
 */

export type PerpSide = Perp["side"];

export const TRADE_FEE = 0.0005; // of the position size
export const NEAR_PCT = 6;
const LOSS_AT_LIQ = 0.95;

const cents = (n: number) => Math.round(n * 100) / 100;
const sign = (side: PerpSide) => (side === "Long" ? 1 : -1);

export const markOf = (asset: string) => marketBySymbol(asset.toLowerCase())?.priceUsd ?? 0;
export const tradeFee = (sizeUsd: number) => Math.max(0.01, cents(sizeUsd * TRADE_FEE));

export const liqFor = (side: PerpSide, price: number, leverage: number) => cents(price * (1 - (sign(side) * LOSS_AT_LIQ) / leverage));

/** How far the price can move before the position closes, always positive. */
export const roomPct = (p: Pick<Perp, "asset" | "liqPrice">) => (Math.abs(p.liqPrice - markOf(p.asset)) / markOf(p.asset)) * 100;

/** Result if it closed at this price. */
export const resultAt = (p: Pick<Perp, "side" | "sizeUsd" | "entryPrice">, price: number) => cents((sign(p.side) * (price - p.entryPrice) * p.sizeUsd) / p.entryPrice);

/** A price this far against (negative) or in favour of (positive) the position. */
export const priceAt = (side: PerpSide, mark: number, pct: number) => {
  const v = mark * (1 + (sign(side) * pct) / 100);
  return v >= 1000 ? Math.round(v) : cents(v);
};

export function openPerp(asset: string, side: PerpSide, marginUsd: number, leverage: number, guards: { stopLoss?: number; takeProfit?: number }): Perp {
  const entryPrice = markOf(asset);
  const p = { id: `perp-${asset.toLowerCase()}-${crypto.randomUUID().slice(0, 8)}`, asset, side, leverage, sizeUsd: cents(marginUsd * leverage), marginUsd, entryPrice, liqPrice: liqFor(side, entryPrice, leverage), pnlUsd: 0, ...guards };
  return { ...p, nearLiquidation: roomPct(p) < NEAR_PCT };
}

/** More margin pushes the liquidation price away and lowers the leverage. */
export function withMargin(p: Perp, usd: number): Perp {
  const marginUsd = cents(p.marginUsd + usd);
  const liqPrice = Math.max(0, cents(p.liqPrice - (sign(p.side) * usd * LOSS_AT_LIQ * p.entryPrice) / p.sizeUsd));
  const next = { ...p, marginUsd, liqPrice, leverage: Math.max(1, Math.round((p.sizeUsd / marginUsd) * 10) / 10) };
  return { ...next, nearLiquidation: roomPct(next) < NEAR_PCT };
}

/** Closing part gives back the same part of the margin and result. The liquidation price stays put. */
export function reducePerp(p: Perp, share: number) {
  const back = { marginUsd: cents(p.marginUsd * share), pnlUsd: cents(p.pnlUsd * share), sizeUsd: cents(p.sizeUsd * share) };
  const feeUsd = tradeFee(back.sizeUsd);
  const next: Perp = { ...p, marginUsd: cents(p.marginUsd - back.marginUsd), pnlUsd: cents(p.pnlUsd - back.pnlUsd), sizeUsd: cents(p.sizeUsd - back.sizeUsd) };
  return { next, ...back, feeUsd, getUsd: Math.max(0, cents(back.marginUsd + back.pnlUsd - feeUsd)) };
}

/** Margin comes from the perps account when there is enough there, otherwise from a token or a card. */
export function planMargin(spend: Portfolio, usd: number, feeUsd: number, chosen: string | null, feeChoice: string | null): PayPlan {
  const need = cents(usd + feeUsd);
  const cash = spend.perps?.cashUsd ?? 0;
  const other = planPay(spend.tokens, need, chosen, "Network A", feeChoice);
  const paid = { ...other, feeUsd: cents(other.feeUsd + feeUsd) };
  if (cash < need) return paid;
  const options = [{ id: "perps", label: "Perps account", hint: `You have ${formatUsd(cash)}` }, ...other.options];
  if (chosen && chosen !== "perps") return { ...paid, options };
  return { options, id: "perps", leaves: formatUsd(need), feeUsd, effects: [{ t: "perpsCash", usd: -need }], networks: ["Network A"], why: "The margin came from your perps account, so there was no network fee." };
}

/** Where money from a position goes: back to the perps account if there is one, otherwise to the wallet, so nothing is left stranded. */
export function creditPerps(p: Portfolio, usd: number): { effects: Effect[]; where: string } {
  return (p.perps?.cashUsd ?? 0) > 0
    ? { effects: [{ t: "perpsCash", usd }], where: "your perps account" }
    : { effects: [{ t: "token", symbol: "usdc", network: "Network A", qty: usd }], where: "your wallet, as USDC" };
}
