/**
 * Sample market data for every token the prototype can show, held or not.
 * The token page, the Buy flow and Receive all read from here, so a price is
 * the same on every screen. Prices match the watchlist and onboarding quotes.
 */

export type Range = "1H" | "1D" | "1W" | "1M" | "1Y";
export const RANGES: Range[] = ["1H", "1D", "1W", "1M", "1Y"];

export type MarketInfo = {
  symbol: string;
  ticker: string;
  name: string;
  priceUsd: number;
  /** Percent change over each range. 1D is "Today". */
  changePct: Record<Range, number>;
  marketCapUsd: number;
  volume24hUsd: number;
  /** Circulating supply, in tokens. */
  supply: number;
  athUsd: number;
  about: string;
  /** Networks you can buy or receive it on. The first is the default. */
  networks: string[];
  /** Pegged to the dollar: no chart drama, offers Money instead of leverage. */
  stable?: boolean;
  /** Has a perps market, so traders get Long and Short. */
  perps?: boolean;
};

const c = (h: number, d: number, w: number, m: number, y: number): Record<Range, number> => ({
  "1H": h,
  "1D": d,
  "1W": w,
  "1M": m,
  "1Y": y,
});

const EVM = ["Network A", "Network B", "Network C"];

export const MARKET: MarketInfo[] = [
  {
    symbol: "musd",
    ticker: "mUSD",
    name: "Digital dollar",
    priceUsd: 1,
    changePct: c(0, 0, 0, 0, 0),
    marketCapUsd: 812_000_000,
    volume24hUsd: 41_000_000,
    supply: 812_000_000,
    athUsd: 1.01,
    about: "A digital dollar that aims to stay worth $1. In your Money account it earns a variable rate.",
    networks: ["Network A", "Network B"],
    stable: true,
  },
  {
    symbol: "eth",
    ticker: "ETH",
    name: "Ethereum",
    priceUsd: 1438.35,
    changePct: c(0.12, 0.21, -3.4, 6.8, -41.2),
    marketCapUsd: 177_020_000_000,
    volume24hUsd: 10_680_000_000,
    supply: 122_290_000,
    athUsd: 4946.05,
    about: "The token of a network that runs apps, stablecoins and most of the tokens in this wallet.",
    networks: EVM,
    perps: true,
  },
  {
    symbol: "btc",
    ticker: "BTC",
    name: "Bitcoin",
    priceUsd: 48237.49,
    changePct: c(0.31, 1.54, 2.9, -4.1, -22.6),
    marketCapUsd: 955_400_000_000,
    volume24hUsd: 28_100_000_000,
    supply: 19_810_000,
    athUsd: 109_114.88,
    about: "The first cryptocurrency. Supply is capped at 21 million.",
    networks: ["Network A"],
    perps: true,
  },
  {
    symbol: "sol",
    ticker: "SOL",
    name: "Solana",
    priceUsd: 60.31,
    changePct: c(-0.18, 1.7, -6.2, 9.4, -55.1),
    marketCapUsd: 31_200_000_000,
    volume24hUsd: 2_400_000_000,
    supply: 517_000_000,
    athUsd: 294.33,
    about: "The token of a fast, low-fee network. It uses a different address format.",
    networks: ["Network S"],
    perps: true,
  },
  {
    symbol: "usdc",
    ticker: "USDC",
    name: "USDC",
    priceUsd: 1,
    changePct: c(0, 0, 0, 0, 0),
    marketCapUsd: 61_700_000_000,
    volume24hUsd: 7_900_000_000,
    supply: 61_700_000_000,
    athUsd: 1.17,
    about: "A dollar stablecoin backed by cash and short-term government bonds.",
    networks: [...EVM, "Network S"],
    stable: true,
  },
  {
    symbol: "usdt",
    ticker: "USDT",
    name: "Tether USD",
    priceUsd: 1,
    changePct: c(0, 0, 0, 0, 0),
    marketCapUsd: 142_300_000_000,
    volume24hUsd: 39_600_000_000,
    supply: 142_300_000_000,
    athUsd: 1.32,
    about: "The largest dollar stablecoin by supply.",
    networks: [...EVM, "Network S"],
    stable: true,
  },
  {
    symbol: "dai",
    ticker: "DAI",
    name: "DAI",
    priceUsd: 1,
    changePct: c(0, 0, 0, 0, 0),
    marketCapUsd: 5_300_000_000,
    volume24hUsd: 180_000_000,
    supply: 5_300_000_000,
    athUsd: 1.22,
    about: "A dollar stablecoin backed by crypto held in smart contracts.",
    networks: EVM,
    stable: true,
  },
  {
    symbol: "op",
    ticker: "OP",
    name: "Optimism",
    priceUsd: 0.62,
    changePct: c(-0.4, -2.3, -8.1, 4.2, -71.4),
    marketCapUsd: 1_040_000_000,
    volume24hUsd: 96_000_000,
    supply: 1_680_000_000,
    athUsd: 4.84,
    about: "The governance token of a lower-fee network built on Ethereum.",
    networks: ["Network B"],
  },
  {
    symbol: "arb",
    ticker: "ARB",
    name: "Arbitrum",
    priceUsd: 0.31,
    changePct: c(0.2, 1.1, -4.6, -9.8, -68.2),
    marketCapUsd: 1_510_000_000,
    volume24hUsd: 210_000_000,
    supply: 4_870_000_000,
    athUsd: 2.39,
    about: "The governance token of a lower-fee network built on Ethereum.",
    networks: ["Network C"],
  },
  {
    symbol: "link",
    ticker: "LINK",
    name: "Chainlink",
    priceUsd: 11.48,
    changePct: c(0.1, 0.9, 3.3, 12.1, -18.7),
    marketCapUsd: 7_330_000_000,
    volume24hUsd: 380_000_000,
    supply: 638_000_000,
    athUsd: 52.7,
    about: "Pays for price feeds and other outside data that apps use.",
    networks: EVM,
  },
  {
    symbol: "uni",
    ticker: "UNI",
    name: "Uniswap",
    priceUsd: 5.12,
    changePct: c(-0.2, -1.4, 1.8, -3.2, -40.5),
    marketCapUsd: 3_070_000_000,
    volume24hUsd: 140_000_000,
    supply: 600_000_000,
    athUsd: 44.92,
    about: "The governance token of a large token-swapping app.",
    networks: EVM,
  },
  {
    symbol: "pol",
    ticker: "POL",
    name: "Polygon",
    priceUsd: 0.17,
    changePct: c(0.3, 0.6, -5.5, -12.4, -64.9),
    marketCapUsd: 1_780_000_000,
    volume24hUsd: 88_000_000,
    supply: 10_450_000_000,
    athUsd: 1.29,
    about: "Pays fees on a lower-cost network that connects to Ethereum.",
    networks: ["Network A"],
  },
  {
    symbol: "ldo",
    ticker: "LDO",
    name: "Lido DAO",
    priceUsd: 0.74,
    changePct: c(-0.5, -3.1, -9.2, 2.6, -52.3),
    marketCapUsd: 663_000_000,
    volume24hUsd: 51_000_000,
    supply: 895_000_000,
    athUsd: 7.3,
    about: "The governance token of a large staking service.",
    networks: ["Network A"],
  },
  {
    symbol: "unsheth",
    ticker: "unshETH",
    name: "unshETH",
    priceUsd: 1474.9,
    changePct: c(0.1, 0.3, -3.1, 6.2, -39.8),
    marketCapUsd: 4_100_000,
    volume24hUsd: 190_000,
    supply: 2_780,
    athUsd: 4_880.2,
    about: "A bundle of staked ETH tokens. Thin trading, so prices can jump.",
    networks: ["Network A"],
  },
];

export const marketBySymbol = (symbol: string) => MARKET.find((m) => m.symbol === symbol);

/** Tokens offered in the Buy picker, in this order. */
export const BUYABLE = ["musd", "eth", "btc", "sol", "usdc", "usdt", "dai", "link", "uni", "op", "arb", "pol"];

// ---------- Addresses ----------

/** This account's address on the shared-format networks, and on Network S. */
export const EVM_ADDRESS = "0x7ac3e19b4f2d0c85a6e9b31d7f04c2e8b5d10576";
export const S_ADDRESS = "7xKp3QmR9vT2wYbN5cL8dF4gH6jA1sE3uZ0oWq9iMnB";

export const RECEIVE_NETWORKS: { network: string; address: string; note: string }[] = [
  { network: "Network A", address: EVM_ADDRESS, note: "Main network. Higher fees." },
  { network: "Network B", address: EVM_ADDRESS, note: "Low fees" },
  { network: "Network C", address: EVM_ADDRESS, note: "Low fees" },
  { network: "Network S", address: S_ADDRESS, note: "Different address format" },
];

export const shortAddress = (a: string) => `${a.slice(0, 6)}…${a.slice(-5)}`;

// ---------- Buying ----------

/** Price impact plus spread on the best route. Matches onboarding's TRADE_ROUTE_COST. */
export const BUY_ROUTE_COST = 0.003;
export const BUY_MIN_USD = 10;
export const BUY_MAX_USD = 5_000;

export function buyQuote(m: MarketInfo, amountUsd: number) {
  // Digital dollars are minted 1:1. Everything else goes through a route.
  const valueUsd = m.symbol === "musd" ? amountUsd : Math.floor(amountUsd * (1 - BUY_ROUTE_COST) * 100) / 100;
  return { valueUsd, qty: valueUsd / m.priceUsd };
}

export function formatTokenQty(qty: number, m: Pick<MarketInfo, "priceUsd" | "ticker">) {
  const d = m.priceUsd >= 1000 ? 5 : m.priceUsd >= 10 ? 3 : 2;
  return `${qty.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d })} ${m.ticker}`;
}

// ---------- Chart ----------

const POINTS = 72;

/** Small seeded generator so a chart looks the same on every load. */
function rng(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 10_000) / 10_000;
  };
}

/** Price points for a range, ending exactly at the current price. */
export function priceSeries(m: MarketInfo, range: Range): number[] {
  const end = m.priceUsd;
  const start = end / (1 + m.changePct[range] / 100);
  const rand = rng(`${m.symbol}-${range}`);
  const vol = m.stable ? 0.0004 : range === "1H" ? 0.002 : range === "1D" ? 0.006 : 0.014;
  const walk = [0];
  for (let i = 1; i < POINTS; i++) walk.push(walk[i - 1] + (rand() - 0.5) * 2 * vol);
  const last = walk[POINTS - 1];
  // Pin both ends: start price on the left, current price on the right.
  return walk.map((w, i) => {
    const t = i / (POINTS - 1);
    const base = start + (end - start) * t;
    return base * (1 + (w - last * t));
  });
}

/** Label for the time at point i of a range, counting back from now. */
export function pointLabel(range: Range, i: number, now = new Date()): string {
  const span = { "1H": 3_600_000, "1D": 86_400_000, "1W": 7 * 86_400_000, "1M": 30 * 86_400_000, "1Y": 365 * 86_400_000 }[range];
  const at = new Date(now.getTime() - span * (1 - i / (POINTS - 1)));
  if (range === "1H" || range === "1D") return at.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (range === "1Y") return at.toLocaleDateString("en-US", { month: "short", year: "numeric" });
  return at.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export const RANGE_LABEL: Record<Range, string> = {
  "1H": "Past hour",
  "1D": "Today",
  "1W": "Past week",
  "1M": "Past month",
  "1Y": "Past year",
};

export function compactUsd(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 2 }).format(n);
}

export function compactNumber(n: number) {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n);
}
