import { predictionById, sideCents } from "@/data/explore";
import { formatUsd, shortUsd } from "@/lib/format";
import type { Effect, TxDraft } from "@/lib/ledger";
import { buyQuote, formatTokenQty, marketBySymbol, type MarketInfo } from "@/lib/market";

/**
 * First moves and purchases. Each builds one draft: the pending label, the
 * change to the ledger and the receipt. A New user's wallet is only ever what
 * those drafts put in it, so Home, totals and Activity agree.
 */

export type PayMethod = "apple" | "card" | "bank";
export type TradeAsset = "eth" | "sol" | "usdc";

export type FirstMove =
  | { kind: "save"; amountUsd: number; method: PayMethod }
  | { kind: "trade"; amountUsd: number; asset: TradeAsset }
  | { kind: "predict"; stakeUsd: number; marketId: MarketId };

// ---------- Save ----------

export const PAY_METHODS: { id: PayMethod; label: string; hint: string }[] = [
  { id: "apple", label: "Apple Pay", hint: "Fastest" },
  { id: "card", label: "Card", hint: "Debit or credit" },
  { id: "bank", label: "Bank", hint: "1 to 3 days" },
];

/** Variable APY on mUSD in the Money account. The page shows it ticking live around this. */
export const MUSD_BASE_APY = 4.1;

// ---------- Trade ----------

export const TRADE_ASSETS: {
  id: TradeAsset;
  name: string;
  ticker: string;
  tag: string;
  priceUsd: number;
}[] = [
  { id: "eth", name: "Ethereum", ticker: "ETH", tag: "Most popular", priceUsd: 1438.35 },
  { id: "sol", name: "Solana", ticker: "SOL", tag: "Fast and low fees", priceUsd: 60.31 },
  { id: "usdc", name: "USDC", ticker: "USDC", tag: "Stay in dollars", priceUsd: 1 },
];

/** Price impact plus spread on the best route. Network fee is paid for the user. */
export const TRADE_ROUTE_COST = 0.003;

export function tradeQuote(asset: TradeAsset, amountUsd: number) {
  const a = TRADE_ASSETS.find((x) => x.id === asset)!;
  const valueUsd = Math.floor(amountUsd * (1 - TRADE_ROUTE_COST) * 100) / 100;
  const qty = valueUsd / a.priceUsd;
  return { asset: a, valueUsd, qty };
}

export function formatAssetQty(qty: number, priceUsd: number, ticker: string) {
  const d = priceUsd >= 100 ? 5 : priceUsd >= 10 ? 3 : 2;
  return `${qty.toFixed(d)} ${ticker}`;
}

// ---------- Predict ----------

export type MarketId = "49ers" | "arsenal";

export const MARKETS: { id: MarketId; market: string; title: string; side: "Yes"; priceCents: number }[] = [
  { id: "49ers", market: "m-49ers", title: "49ers win the 2027 title", side: "Yes", priceCents: 24 },
  { id: "arsenal", market: "m-arsenal", title: "Arsenal win EPL 2027", side: "Yes", priceCents: 70 },
];

/** Payout if the outcome happens: stake / price. $10 at 24¢ is about $41.67. */
export const payoutIfYes = (stakeUsd: number, priceCents: number) =>
  Math.round((stakeUsd / (priceCents / 100)) * 100) / 100;

// ---------- Drafts ----------

/** Buying a token with a card or bank. Digital dollars go to the Money account, where they earn. */
export function buyDraft(m: MarketInfo, amountUsd: number, method: PayMethod, network: string): TxDraft {
  const q = buyQuote(m, amountUsd, method);
  const pay = PAY_METHODS.find((x) => x.id === method)!.label;
  const money = m.symbol === "musd";
  const got = formatTokenQty(q.qty, m);
  return {
    label: `Buying ${shortUsd(amountUsd)} of ${m.ticker}`,
    effects: money ? [{ t: "money", usd: q.valueUsd }] : [{ t: "token", symbol: m.symbol, network, qty: q.qty }],
    tx: {
      kind: "buy",
      title: `Bought ${m.ticker}`,
      detail: money ? `${pay} · Money account` : `${pay} · ${network}`,
      amountUsd: q.valueUsd,
      direction: "in",
      symbol: m.symbol,
      gave: { label: `${formatUsd(amountUsd)} with ${pay}`, usd: amountUsd },
      got: { label: got, usd: q.valueUsd, network: money ? undefined : network },
      feeUsd: q.feeUsd,
      networks: [network],
      why: money
        ? "Digital dollars go straight to your Money account, where they earn. No extra step."
        : `The fee was inside the price you saw, so ${got} is what arrived.`,
      next: money ? { label: "Open Money", href: "/money" } : { label: `See ${m.ticker}`, href: `/token/${m.symbol}` },
    },
  };
}

export function predictionDraft(marketId: string, side: "Yes" | "No", usd: number, pay: { effects: Effect[]; leaves: string; feeUsd: number; why: string; networks: string[] }): TxDraft {
  const m = predictionById(marketId)!;
  const price = sideCents(m, side);
  const shares = usd / (price / 100);
  return {
    label: `Buying ${side} · ${m.question.length > 24 ? `${m.question.slice(0, 22).trim()}…` : m.question}`,
    about: marketId,
    effects: [...pay.effects, { t: "prediction", marketId, side, shares, costUsd: usd }],
    tx: {
      kind: "predict",
      title: `Bought ${side} · ${m.question}`,
      detail: `${shares.toFixed(2)} shares at ${price}¢`,
      amountUsd: usd,
      direction: "out",
      gave: { label: pay.leaves, usd: usd + pay.feeUsd },
      got: { label: `${shares.toFixed(2)} ${side} shares`, usd },
      feeUsd: pay.feeUsd,
      networks: pay.networks,
      why: pay.why,
      next: { label: "See the market", href: `/market?id=${marketId}` },
    },
  };
}

export function firstMoveDraft(m: FirstMove): TxDraft {
  const onHome = { startOnHome: true };
  if (m.kind === "save") return { ...buyDraft(marketBySymbol("musd")!, m.amountUsd, m.method, "Network A"), ...onHome };
  if (m.kind === "trade") {
    const mk = marketBySymbol(m.asset)!;
    const d = buyDraft(mk, m.amountUsd, "card", mk.networks[0]);
    return { ...d, ...onHome, label: `Swapping ${shortUsd(m.amountUsd)} for ${mk.ticker}`, tx: { ...d.tx, why: "We picked the network and paid its fee for you." } };
  }
  const id = MARKETS.find((x) => x.id === m.marketId)!.market;
  return {
    ...predictionDraft(id, "Yes", m.stakeUsd, { effects: [], leaves: `${formatUsd(m.stakeUsd)} from card`, feeUsd: 0, networks: ["Network A"], why: "We paid the network fee for you. Each share pays $1 if it happens." }),
    ...onHome,
  };
}
