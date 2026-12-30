import type { Token } from "@/data/mock";
import { planFee, qtyOf, spendEffects, takeFrom, type FeePlan } from "@/lib/fees";
import { PAY_METHODS, type PayMethod } from "@/lib/firstMove";
import { formatUsd } from "@/lib/format";
import type { Effect } from "@/lib/ledger";
import { BUY_ROUTE_COST, BANK_COST, formatTokenQty, marketBySymbol } from "@/lib/market";
import { networkById } from "@/lib/networks";

/**
 * Paying a dollar amount for something that is not a swap: a prediction, margin
 * for a trade, a collectible. Uses a token the person holds when one is big
 * enough, and a card when none is, so there is always a way to pay.
 */
export type PayOption = { id: string; label: string; hint: string };

export type PayPlan = {
  options: PayOption[];
  id: string;
  /** "10.00 USDC" or "$10.00 with Apple Pay". */
  leaves: string;
  /** Everything on top of the amount itself. */
  feeUsd: number;
  effects: Effect[];
  why: string;
  networks: string[];
  fee?: FeePlan;
};

const MARGIN = 1.01; // room for the fee when deciding if a token is big enough

export function planPay(tokens: Token[], usd: number, chosen: string | null, network = "Network A", feeChoice: string | null = null, notWith?: string): PayPlan {
  const enough = tokens
    .filter((t) => t.symbol !== notWith && t.valueUsd >= usd * MARGIN + 0.2)
    .sort((a, b) => Number(!!marketBySymbol(b.symbol)?.stable) - Number(!!marketBySymbol(a.symbol)?.stable) || b.valueUsd - a.valueUsd);
  const options: PayOption[] = [
    ...enough.map((t) => ({ id: t.symbol, label: t.ticker, hint: `You have ${formatUsd(t.valueUsd)}` })),
    ...PAY_METHODS.filter((p) => p.id !== "bank").map((p) => ({ id: p.id, label: p.label, hint: p.hint })),
  ];
  const id = options.some((o) => o.id === chosen) ? chosen! : options[0].id;
  const token = enough.find((t) => t.symbol === id);

  if (!token) {
    const feeUsd = Math.round(usd * (id === "bank" ? BANK_COST : BUY_ROUTE_COST) * 100) / 100;
    const label = PAY_METHODS.find((p) => p.id === (id as PayMethod))!.label;
    return { options, id, leaves: `${formatUsd(usd + feeUsd)} with ${label}`, feeUsd, effects: [], networks: [network], why: "Paid with your card, so nothing left your wallet. We covered the network fee." };
  }

  const m = marketBySymbol(token.symbol)!;
  const convertUsd = m.stable ? 0 : Math.round(usd * BUY_ROUTE_COST * 100) / 100;
  const qty = (usd + convertUsd) / m.priceUsd;
  const from = takeFrom(token, qty, network)[0]?.network ?? network;
  const fee = planFee(tokens, from, networkById(from).feeUsd, { symbol: token.symbol, qty }, feeChoice);
  return {
    options,
    id,
    leaves: formatTokenQty(qty, m),
    feeUsd: convertUsd + fee.usd,
    effects: spendEffects(tokens, token.symbol, Math.min(qty, qtyOf(token)), fee, network),
    networks: Array.from(new Set([from, network])),
    why: `${m.stable ? "" : `We swapped your ${m.ticker} to pay for it. `}${fee.why}`,
    fee,
  };
}
