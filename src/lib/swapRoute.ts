import type { Token } from "@/data/mock";
import { takeFrom } from "@/lib/fees";
import { BUY_ROUTE_COST, type MarketInfo } from "@/lib/market";
import { BRIDGE_FEE_USD, networkById } from "@/lib/networks";

/**
 * Mock swap routing. Moving between networks is part of a swap: the route
 * handles it and the review says so. Same token on both sides is a plain move.
 */
export type SwapRoute = {
  fromUsd: number;
  /** Token amount that arrives. */
  getQty: number;
  getUsd: number;
  /** Networks the tokens come from, and how much from each. */
  parts: { network: string; qty: number }[];
  /** Network that charges the main fee. */
  feeNetwork: string;
  networkFeeUsd: number;
  routeFeeUsd: number;
  impactPct: number;
  /** Networks that have to be crossed. */
  crosses: string[];
  networks: string[];
};

export const IMPACT_WARN = 3;

export function quoteSwap(from: Token, fromM: MarketInfo, toM: MarketInfo, qty: number, toNetwork: string, fromNetwork?: string, drift = 0): SwapRoute {
  const fromUsd = qty * fromM.priceUsd;
  const parts = takeFrom(from, qty, fromNetwork ?? toNetwork);
  const crosses = parts.map((p) => p.network).filter((n) => n !== toNetwork);
  const feeNetwork = parts[0]?.network ?? fromNetwork ?? toNetwork;
  const networkFeeUsd = Math.round((networkById(feeNetwork).feeUsd + crosses.length * BRIDGE_FEE_USD) * 100) / 100;
  const same = fromM.symbol === toM.symbol;
  // Thin markets move more. Stablecoins and the big tokens barely move at these sizes.
  const thin = Math.min(fromM.volume24hUsd, toM.volume24hUsd);
  const impactPct = same ? 0 : Math.min(60, (fromUsd / thin) * 2000);
  const routeFeeUsd = same ? 0 : Math.round(fromUsd * BUY_ROUTE_COST * 100) / 100;
  const getUsd = Math.max(0, fromUsd * (1 - impactPct / 100) * (1 + (same ? 0 : drift)) - routeFeeUsd);
  return {
    fromUsd,
    getQty: getUsd / toM.priceUsd,
    getUsd,
    parts,
    feeNetwork,
    networkFeeUsd,
    routeFeeUsd,
    impactPct,
    crosses,
    networks: Array.from(new Set([...parts.map((p) => p.network), toNetwork])),
  };
}
