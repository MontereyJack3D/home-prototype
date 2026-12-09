/**
 * Typed mock data for the three demo user states.
 *
 * Numbers come straight from the prototype brief. Screens never read this file
 * directly: they go through the balance service (src/lib/balanceService.ts),
 * which derives every total from these line items so they always match.
 */

import type { ActionId } from "@/lib/actions";

export type UserState = "new" | "holder" | "trader";

/** How many times each action was used in past sessions. Drives Trader defaults and least-used replacement. */
export type UsageCounts = Partial<Record<ActionId, number>>;

// ---------- Types ----------

export type NetworkHolding = {
  network: string;
  valueUsd: number;
  /** Token amount on this network, as a display string to keep exact decimals. */
  amount: string;
};

export type Token = {
  symbol: string; // route key for /token/[symbol], lowercase
  ticker: string; // display, e.g. "ETH"
  name: string;
  valueUsd: number;
  /** Present when the asset is held on more than one network. Sums to valueUsd. */
  networks?: NetworkHolding[];
  /** Short tag shown under the row, e.g. "Margin available". */
  note?: string;
};

export type Prediction = {
  id: string;
  market: string;
  side: "Yes" | "No";
  /** Market probability for the chosen side, 0 to 100. */
  marketPct: number;
  valueUsd: number;
  pnlUsd: number;
};

export type Perp = {
  id: string;
  asset: string;
  side: "Long" | "Short";
  leverage: number;
  sizeUsd: number;
  entryPrice: number;
  liqPrice: number;
  pnlUsd: number;
  /** True when price is within 6% of liquidation. */
  nearLiquidation: boolean;
};

export type PerpsAccount = {
  /** Account equity: margin in use + unrealized P&L + free collateral. Counts toward the total. */
  equityUsd: number;
  positions: Perp[];
};

export type WatchItem = {
  ticker: string;
  priceUsd: number;
  changePct: number;
};

export type PendingTx = {
  id: string;
  label: string;
  status: "pending" | "confirmed";
  /** How long until it confirms. Defaults to 10s. */
  resolveAfterMs?: number;
  /** Start the countdown only once Home is on screen, so the pill is seen there. */
  startOnHome?: boolean;
};

export type Suggestion = {
  id: string;
  /** Muting key for "Not now". */
  type: string;
  kind: "safety" | "swap" | "bridge" | "leverage" | "setup";
  title: string;
  body: string;
  cta: string;
};

export type Incident = {
  id: string;
  severity: "incident" | "safety";
  message: string;
};

export type ChecklistItem = {
  id: string;
  label: string;
  done: boolean;
};

export type MockAccount = {
  accountName: string;
  unreadNotifications: number;
  /** Stated figures from the brief. The balance service checks its derived totals against these. */
  stated: {
    totalUsd: number;
    todayChangeUsd: number;
    todayChangePct: number;
    tokensUsd: number;
    openPnlUsd?: number;
  };
  tokens: Token[];
  predictions: Prediction[];
  perps: PerpsAccount | null;
  watchlist: WatchItem[];
  pendingTx: PendingTx | null;
  suggestions: Suggestion[];
  incident: Incident | null;
  checklist: ChecklistItem[] | null;
  usage: UsageCounts;
};

// ---------- Data ----------

const holder: MockAccount = {
  accountName: "Account 1",
  unreadNotifications: 2,
  stated: {
    totalUsd: 133.94,
    todayChangeUsd: -0.1,
    todayChangePct: -0.07,
    tokensUsd: 22.44,
  },
  predictions: [
    { id: "p-49ers", market: "49ers win 2027 title", side: "Yes", marketPct: 24, valueUsd: 64.0, pnlUsd: 5.1 },
    { id: "p-arsenal", market: "Arsenal win EPL 2027", side: "Yes", marketPct: 70, valueUsd: 47.5, pnlUsd: -1.2 },
  ],
  tokens: [
    {
      symbol: "eth",
      ticker: "ETH",
      name: "Ethereum",
      valueUsd: 6.92,
      networks: [
        { network: "Network A", valueUsd: 4.99, amount: "0.00347" },
        { network: "Network B", valueUsd: 1.93, amount: "0.00134" },
      ],
    },
    { symbol: "op", ticker: "OP", name: "Optimism", valueUsd: 4.83 },
    { symbol: "unsheth", ticker: "unshETH", name: "unshETH", valueUsd: 1.88 },
    { symbol: "dai", ticker: "DAI", name: "DAI", valueUsd: 1.27, note: "Idle" },
    // Small balances that bring tokens to exactly $22.44
    { symbol: "link", ticker: "LINK", name: "Chainlink", valueUsd: 2.41 },
    { symbol: "uni", ticker: "UNI", name: "Uniswap", valueUsd: 1.96 },
    { symbol: "arb", ticker: "ARB", name: "Arbitrum", valueUsd: 1.52 },
    { symbol: "pol", ticker: "POL", name: "Polygon", valueUsd: 0.98 },
    { symbol: "ldo", ticker: "LDO", name: "Lido DAO", valueUsd: 0.67 },
  ],
  perps: null,
  watchlist: [],
  pendingTx: { id: "tx-arsenal", label: "Buying Yes · Arsenal", status: "pending" },
  suggestions: [
    {
      id: "s-dai-musd",
      type: "idle-stable-to-musd",
      kind: "swap",
      title: "Your $1.27 DAI is sitting idle",
      body: "Swap it to mUSD to earn in your Money account. This is a swap, so the rate and a small fee apply.",
      cta: "Review swap",
    },
  ],
  incident: null,
  checklist: null,
  usage: { buy: 6, predict: 9, swap: 4, send: 3, receive: 1 },
};

const trader: MockAccount = {
  accountName: "Trading",
  unreadNotifications: 5,
  stated: {
    totalUsd: 4812.4,
    todayChangeUsd: 126.3,
    todayChangePct: 2.7,
    tokensUsd: 1012.4,
    openPnlUsd: 88.4,
  },
  perps: {
    // $4,812.40 total - $1,012.40 tokens - $300.00 prediction = $3,500.00 perps account equity
    equityUsd: 3500.0,
    positions: [
      {
        id: "perp-btc",
        asset: "BTC",
        side: "Long",
        leverage: 5,
        sizeUsd: 2500,
        entryPrice: 46900,
        liqPrice: 38200,
        pnlUsd: 72.1,
        nearLiquidation: false,
      },
      {
        id: "perp-eth",
        asset: "ETH",
        side: "Short",
        leverage: 10,
        sizeUsd: 1000,
        entryPrice: 1392,
        liqPrice: 1520,
        pnlUsd: -31.6,
        nearLiquidation: true,
      },
    ],
  },
  predictions: [
    { id: "p-49ers-t", market: "49ers win 2027 title", side: "Yes", marketPct: 24, valueUsd: 300.0, pnlUsd: 47.9 },
  ],
  tokens: [
    {
      symbol: "usdc",
      ticker: "USDC",
      name: "USD Coin",
      valueUsd: 612.0,
      note: "Margin available",
      networks: [
        { network: "Network A", valueUsd: 400.0, amount: "400.00" },
        { network: "Network B", valueUsd: 150.0, amount: "150.00" },
        { network: "Network C", valueUsd: 62.0, amount: "62.00" },
      ],
    },
    { symbol: "eth", ticker: "ETH", name: "Ethereum", valueUsd: 288.1 },
    { symbol: "sol", ticker: "SOL", name: "Solana", valueUsd: 84.3 },
    { symbol: "op", ticker: "OP", name: "Optimism", valueUsd: 28.0 },
  ],
  watchlist: [
    { ticker: "BTC", priceUsd: 48237.49, changePct: 1.54 },
    { ticker: "ETH", priceUsd: 1438.35, changePct: 0.21 },
    { ticker: "SOL", priceUsd: 60.31, changePct: 1.7 },
  ],
  pendingTx: null,
  suggestions: [
    {
      id: "s-eth-liq",
      type: "near-liquidation",
      kind: "safety",
      title: "Your ETH short is close to liquidation",
      body: "ETH is within 6% of your $1,520 liquidation price. Add margin or reduce the position to lower the risk.",
      cta: "Manage position",
    },
  ],
  incident: {
    id: "inc-perps-deposits",
    severity: "incident",
    message: "Perps deposits delayed on Network A. Your funds are safe. Open positions are not affected.",
  },
  checklist: null,
  // Top 4 become the Trader shortcut row: Perps, Predict, Swap, Send.
  usage: { perps: 42, predict: 18, swap: 15, send: 9, bridge: 4, receive: 3, buy: 2, copy: 1 },
};

const fresh: MockAccount = {
  accountName: "Account 1",
  unreadNotifications: 1,
  stated: { totalUsd: 0, todayChangeUsd: 0, todayChangePct: 0, tokensUsd: 0 },
  tokens: [],
  predictions: [],
  perps: null,
  watchlist: [],
  pendingTx: null,
  suggestions: [],
  incident: null,
  checklist: [
    { id: "backup", label: "Back up your wallet", done: true },
    { id: "fund", label: "Add funds", done: false },
    { id: "first-move", label: "Make your first move", done: false },
  ],
  usage: {},
};

export const MOCK: Record<UserState, MockAccount> = {
  new: fresh,
  holder,
  trader,
};

/** Every token symbol that has a /token/[symbol] page, across all states. */
// Plus "musd": the token a New user's Save first move produces.
export const ALL_TOKEN_SYMBOLS = Array.from(
  new Set([...Object.values(MOCK).flatMap((a) => a.tokens.map((t) => t.symbol)), "musd"]),
);
