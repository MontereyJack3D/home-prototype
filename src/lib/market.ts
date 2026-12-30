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
  /** Follows something outside crypto. */
  rwa?: { what: string; follows: string; notFor: string; hours: string };
  /** Not on a verified list. Only shows after a search or an import. */
  unlisted?: boolean;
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

/** Real-world assets. Same shape as a token, so they share the token page, Buy, Swap and Send. */
export const RWA_MARKET: MarketInfo[] = [
  {
    symbol: "rwa-gold",
    ticker: "GLD",
    name: "Gold",
    priceUsd: 3987.2,
    changePct: c(0.05, 0.42, 1.3, 3.8, 48.2),
    marketCapUsd: 1_900_000_000,
    volume24hUsd: 64_000_000,
    supply: 476_000,
    athUsd: 4356.3,
    about: "Each token stands for one troy ounce of gold held in a vault by the company that issues it.",
    networks: ["Network A"],
    rwa: {
      what: "1 token = 1 troy ounce",
      follows: "The price of one troy ounce of gold",
      notFor: "People in countries where the issuer isn't allowed to sell it. You may be asked to confirm where you live.",
      hours: "Trades all day. The gold price it follows pauses on weekends.",
    },
  },
  {
    symbol: "rwa-tbill",
    ticker: "TB",
    name: "US Treasury bills",
    priceUsd: 107.64,
    changePct: c(0, 0.01, 0.08, 0.34, 4.1),
    marketCapUsd: 720_000_000,
    volume24hUsd: 18_000_000,
    supply: 6_690_000,
    athUsd: 107.64,
    about: "Tracks a fund of short-term US government debt. The price rises slowly as interest builds up.",
    networks: ["Network A"],
    rwa: {
      what: "Short-term government debt",
      follows: "A fund of US government debt that is repaid within months",
      notFor: "People in the United States, and people in countries under sanctions.",
      hours: "The price updates once each working day.",
    },
  },
  {
    symbol: "rwa-500",
    ticker: "500",
    name: "Large US companies",
    priceUsd: 684.11,
    changePct: c(-0.02, -0.36, 0.9, 2.2, 15.4),
    marketCapUsd: 310_000_000,
    volume24hUsd: 22_000_000,
    supply: 453_000,
    athUsd: 691.2,
    about: "Follows a list of 500 large US companies. You own a token that tracks the price, not the shares.",
    networks: ["Network A"],
    rwa: {
      what: "Follows 500 companies",
      follows: "The combined share price of 500 large US companies",
      notFor: "People in the United States, Canada and the United Kingdom.",
      hours: "Trades all day. Prices can jump when the stock market opens.",
    },
  },
];

/** A token whose name matches an action. Shows that search puts the action first. */
export const LOOKALIKE: MarketInfo = {
  symbol: "send",
  ticker: "SEND",
  name: "Send",
  priceUsd: 0.01,
  changePct: c(0.1, 0.65, -4.2, -11.8, -62.3),
  marketCapUsd: 4_100_000,
  volume24hUsd: 62_000,
  supply: 410_000_000,
  athUsd: 0.09,
  about: "A small token that shares its name with an action. It has nothing to do with sending.",
  networks: ["Network B"],
};

/** Only reachable by importing its address. */
export const UNLISTED: MarketInfo = {
  symbol: "beans",
  ticker: "BEANS",
  name: "Coffee Beans",
  priceUsd: 0.02,
  changePct: c(1.2, 8.4, -22.1, -48.0, -91.3),
  marketCapUsd: 84_000,
  volume24hUsd: 2_100,
  supply: 4_200_000,
  athUsd: 0.31,
  about: "A small community token. It is not on any verified list, so nobody has checked who made it.",
  networks: ["Network B"],
  unlisted: true,
};

export const ALL_MARKETS: MarketInfo[] = [...MARKET, ...RWA_MARKET, LOOKALIKE, UNLISTED];
export const marketBySymbol = (symbol: string) => ALL_MARKETS.find((m) => m.symbol === symbol);

/** Tokens offered in the Buy picker, in this order. */
export const BUYABLE = ["musd", "eth", "btc", "sol", "usdc", "usdt", "dai", "link", "uni", "op", "arb", "pol"];

// ---------- Addresses ----------

/** This account's address on the shared-format networks, and on Network S. */
export const EVM_ADDRESS = "0x7ac3e19b4f2d0c85a6e9b31d7f04c2e8b5d10576";
export const S_ADDRESS = "7xKp3QmR9vT2wYbN5cL8dF4gH6jA1sE3uZ0oWq9iMnB";

/** Each account has its own. Made up from the main one so it stays the same every time. */
const sAddress = (address: string) => {
  if (address === EVM_ADDRESS) return S_ADDRESS;
  const by = (parseInt(address.slice(2, 8), 16) % (S_ADDRESS.length - 1)) + 1;
  return S_ADDRESS.slice(by) + S_ADDRESS.slice(0, by);
};

export const receiveNetworks = (address: string): { network: string; address: string; note: string }[] => [
  { network: "Network A", address, note: "Main network. Higher fees." },
  { network: "Network B", address, note: "Low fees" },
  { network: "Network C", address, note: "Low fees" },
  { network: "Network S", address: sAddress(address), note: "Different address format" },
];

export const shortAddress = (a: string) => `${a.slice(0, 6)}…${a.slice(-5)}`;

// ---------- Buying ----------

/** What the best route costs, as a share of the amount. */
export const BUY_ROUTE_COST = 0.003;
export const BANK_COST = 0.001;
export const BUY_MIN_USD = 10;
export const BUY_MAX_USD = 5_000;

export function buyQuote(m: MarketInfo, amountUsd: number, method: "apple" | "card" | "bank" = "apple") {
  // Digital dollars are made 1:1. Everything else goes through a route.
  const rate = m.symbol === "musd" ? 0 : method === "bank" ? BANK_COST : BUY_ROUTE_COST;
  const valueUsd = Math.floor(amountUsd * (1 - rate) * 100 + 1e-6) / 100;
  return { valueUsd, qty: valueUsd / m.priceUsd, feeUsd: Math.round((amountUsd - valueUsd) * 100) / 100 };
}

export function formatTokenQty(qty: number, m: Pick<MarketInfo, "priceUsd" | "ticker">) {
  return `${formatAmount(qty, m.priceUsd)} ${m.ticker}`;
}

/** More decimals for pricier tokens. Tiny amounts never read as zero. */
export function formatAmount(qty: number, priceUsd: number) {
  let d = priceUsd >= 1000 ? 5 : priceUsd >= 10 ? 3 : 2;
  while (qty > 0 && d < 8 && qty < 10 ** -d) d++;
  return qty.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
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
