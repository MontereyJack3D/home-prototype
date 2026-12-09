import type { MockAccount, Prediction, Token } from "@/data/mock";
import { formatUsd } from "@/lib/format";
import { buyQuote, marketBySymbol } from "@/lib/market";

/**
 * A new user's first move from onboarding. Completing one turns the New wallet
 * into a Holder that owns exactly what was just bought, so Home, the token
 * drawer and every total agree.
 */

export type PayMethod = "apple" | "card" | "bank";
export type TradeAsset = "eth" | "sol" | "usdc";

export type FirstMove =
  | { kind: "save"; amountUsd: number; method: PayMethod; apyPct: number; at: number }
  | { kind: "trade"; amountUsd: number; asset: TradeAsset; at: number }
  | { kind: "predict"; stakeUsd: number; marketId: MarketId; at: number }
  /** Bought from the Buy flow (Add funds) instead of an onboarding path. */
  | { kind: "buy"; amountUsd: number; symbol: string; method: PayMethod; network: string; at: number };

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

export const MARKETS: { id: MarketId; title: string; side: "Yes"; priceCents: number }[] = [
  { id: "49ers", title: "49ers win the 2027 title", side: "Yes", priceCents: 24 },
  { id: "arsenal", title: "Arsenal win EPL 2027", side: "Yes", priceCents: 70 },
];

/** Payout if the outcome happens: stake / price. $10 at 24¢ is about $41.67. */
export const payoutIfYes = (stakeUsd: number, priceCents: number) =>
  Math.round((stakeUsd / (priceCents / 100)) * 100) / 100;

// ---------- Result ----------

const fundedUsd = (m: FirstMove) => (m.kind === "predict" ? m.stakeUsd : m.amountUsd);

export function pendingLabel(m: FirstMove): string {
  switch (m.kind) {
    case "save":
      return `Buying ${formatUsd(m.amountUsd).replace(".00", "")} of mUSD`;
    case "trade":
      return `Swapping ${formatUsd(m.amountUsd).replace(".00", "")} for ${TRADE_ASSETS.find((a) => a.id === m.asset)!.ticker}`;
    case "buy":
      return `Buying ${formatUsd(m.amountUsd).replace(".00", "")} of ${marketBySymbol(m.symbol)!.ticker}`;
    case "predict":
      return `Buying Yes · ${MARKETS.find((x) => x.id === m.marketId)!.title.split(" ")[0]}`;
  }
}

/** The Holder account a first move produces. */
export function accountFromFirstMove(m: FirstMove): MockAccount {
  const tokens: Token[] = [];
  const predictions: Prediction[] = [];

  if (m.kind === "save") {
    tokens.push({
      symbol: "musd",
      ticker: "mUSD",
      name: "Digital dollar",
      valueUsd: m.amountUsd,
      note: `Earning about ${m.apyPct.toFixed(1)}% in Money`,
    });
  } else if (m.kind === "trade") {
    const q = tradeQuote(m.asset, m.amountUsd);
    tokens.push({
      symbol: q.asset.id,
      ticker: q.asset.ticker,
      name: q.asset.name,
      valueUsd: q.valueUsd,
      networks: [
        {
          network: "Network A",
          valueUsd: q.valueUsd,
          amount: formatAssetQty(q.qty, q.asset.priceUsd, "").trim(),
        },
      ],
    });
  } else if (m.kind === "buy") {
    const mk = marketBySymbol(m.symbol)!;
    const q = buyQuote(mk, m.amountUsd);
    tokens.push({
      symbol: mk.symbol,
      ticker: mk.ticker,
      name: mk.name,
      valueUsd: q.valueUsd,
      networks: [
        { network: m.network, valueUsd: q.valueUsd, amount: formatAssetQty(q.qty, mk.priceUsd, "").trim() },
      ],
    });
  } else {
    const mk = MARKETS.find((x) => x.id === m.marketId)!;
    predictions.push({
      id: `first-${mk.id}`,
      market: mk.title,
      side: mk.side,
      marketPct: mk.priceCents,
      valueUsd: m.stakeUsd,
      pnlUsd: 0,
    });
  }

  const tokensUsd = tokens.reduce((a, t) => a + t.valueUsd, 0);
  const totalUsd = tokensUsd + predictions.reduce((a, p) => a + p.valueUsd, 0);

  return {
    accountName: "Account 1",
    notifications: [
      {
        id: `n-first-${m.at}`,
        kind: "incoming",
        title: `You added ${formatUsd(fundedUsd(m))}`,
        body: "It arrived and went straight into your first move.",
        minsAgo: 1,
        unread: true,
      },
    ],
    transactions: [
      {
        id: `t-first-fund-${m.at}`,
        kind: "buy",
        title: "Added funds",
        detail: m.kind === "save" || m.kind === "buy" ? PAY_METHODS.find((x) => x.id === m.method)!.label : "Card",
        amountUsd: fundedUsd(m),
        direction: "in",
        minsAgo: 1,
      },
    ],
    stated: { totalUsd, todayChangeUsd: 0, todayChangePct: 0, tokensUsd },
    tokens,
    predictions,
    perps: null,
    watchlist: [],
    pendingTx: null,
    signals: { txCount: 1 },
    incident: null,
    checklist: [
      { id: "backup", label: "Back up your wallet", done: true },
      { id: "fund", label: "Add funds", done: true },
      { id: "first-move", label: "Make your first move", done: true },
    ],
    usage: {},
  };
}
