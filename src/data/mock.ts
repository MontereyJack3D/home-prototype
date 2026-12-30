/**
 * Typed mock data for the three demo user states.
 *
 * Numbers come straight from the prototype brief. Screens never read this file
 * directly: they go through the balance service (src/lib/balanceService.ts),
 * which derives every total from these line items so they always match.
 */

import type { ActionId } from "@/lib/actions";
import { ALL_MARKETS } from "@/lib/market";

export type UserState = "new" | "holder" | "trader";

/** The Trader's sample data comes in two versions: nothing at risk, or several things that need fixing. */
export type TraderDay = "steady" | "attention";

/** How many times each action was used in past sessions. Drives Trader defaults and least-used replacement. */
export type UsageCounts = Partial<Record<ActionId, number>>;

// ---------- Types ----------

export type NetworkHolding = {
  network: string;
  valueUsd: number;
  /** Token amount on this network, as a display string to keep exact decimals. */
  amount: string;
  /** The same amount as a number. Filled in by the balance service. */
  qty?: number;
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
  /** Sent without being asked for and not on any verified list. Treated as a likely scam. */
  unverified?: boolean;
  /** The sample data names no network, so it is assumed to be on the token's usual one. */
  assumedNetwork?: boolean;
  /** The Money account, shown as a row while a person has only one account. */
  inMoney?: boolean;
};

export type Prediction = {
  id: string;
  marketId: string;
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
  /** What the person put in. It can all be lost. */
  marginUsd: number;
  entryPrice: number;
  liqPrice: number;
  pnlUsd: number;
  /** True when price is within 6% of liquidation. */
  nearLiquidation: boolean;
  stopLoss?: number;
  takeProfit?: number;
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

/** A transaction the account already had in flight when the demo starts. */
export type SeedPending = { id: string; label: string; tx: TxDetails };

/** What a suggestion card renders. Built by the ranker in lib/suggestions.ts. */
export type Suggestion = {
  id: string;
  /** Muting key for "Not now". */
  type: string;
  /** Drives the card's plain label: "This is a swap", "Uses leverage" and so on. */
  kind: "safety" | "swap" | "bridge" | "leverage" | "setup" | "stake" | "general";
  title: string;
  body: string;
  cta: string;
};

export type Incident = {
  id: string;
  severity: "incident" | "safety";
  /** Short heading in Notifications. */
  title: string;
  message: string;
  minsAgo: number;
};

export type ChecklistItem = {
  id: string;
  label: string;
  done: boolean;
};

export type TxKind =
  | "receive" | "send" | "buy" | "sell" | "swap" | "bridge" | "predict" | "payout" | "perp" | "deposit"
  | "stake" | "vote" | "site" | "collect" | "money";

/** One side of a transaction, e.g. "2.5 OP" worth $1.55 on Network B. */
export type TxSide = { label: string; usd?: number; network?: string };

export type Transaction = {
  id: string;
  kind: TxKind;
  title: string;
  detail: string;
  amountUsd: number;
  /** in: money arrived (+, green). out: money left (-). move: swaps and bridges, no sign. */
  direction: "in" | "out" | "move";
  /** Minutes before the portfolio loaded. History groups by day from this. */
  minsAgo: number;
  /** Exact time, for anything done in this demo. Wins over minsAgo. */
  at?: number;
  failed?: boolean;
  canceled?: boolean;
  /** Token it is about, so its page can list it. */
  symbol?: string;
  gave?: TxSide;
  got?: TxSide;
  feeUsd?: number;
  /** The one-line explanation of what the app did and why. */
  why?: string;
  networks?: string[];
  /** When it lands, for anything slower than a minute, e.g. "Tomorrow, by 5 PM". */
  arrives?: string;
  /** Person or address on the other side. */
  who?: string;
  siteId?: string;
  /** Opens the same thing again with the details filled in. */
  retry?: string;
  next?: { label: string; href: string };
};

/** Everything about a transaction except when it happened. */
export type TxDetails = Omit<Transaction, "id" | "minsAgo" | "at">;

export type NoticeKind = "incoming" | "position" | "resolved" | "copy" | "service";
/** The kinds a person can turn off. Service problems always show. */
export type NoticeSetting = Exclude<NoticeKind, "service">;

export type Notice = {
  id: string;
  kind: NoticeKind;
  title: string;
  body: string;
  minsAgo: number;
  at?: number;
  unread: boolean;
  /** Every notice opens the thing it is about. */
  href: string;
};

/** Account facts the suggestion rules read that Home does not show directly. */
export type Signals = {
  recoveryPhraseBackedUp: boolean;
  /** Token approvals to unverified or flagged contracts. Comes from the site list in the store. */
  riskyApprovals: { spender: string; token: string }[];
  /** Transactions the user has made (not received). */
  txCount: number;
  /** Networks this account normally uses. Funds elsewhere are "unexpected". */
  usualNetworks: string[];
  /** Predictions that resolved in the user's favour and are waiting to be claimed. */
  claimable: { market: string; payoutUsd: number }[];
  stakesEth: boolean;
  hasCard: boolean;
  postsTrades: boolean;
};

export const DEFAULT_SIGNALS: Signals = {
  recoveryPhraseBackedUp: true,
  riskyApprovals: [],
  txCount: 0,
  usualNetworks: ["Network A"],
  claimable: [],
  stakesEth: false,
  hasCard: false,
  postsTrades: false,
};

export type MockAccount = {
  accountName: string;
  /** Bell count = unread notices the user has not opened yet. */
  notifications: Notice[];
  /** Completed transactions, newest first. Pending ones come from the store. */
  transactions: Transaction[];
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
  pendingTx: SeedPending | null;
  /** Read by the suggestion rules. Missing fields fall back to DEFAULT_SIGNALS. */
  signals?: Partial<Signals>;
  incident: Incident | null;
  checklist: ChecklistItem[] | null;
  usage: UsageCounts;
};

// ---------- Data ----------

const holder: MockAccount = {
  accountName: "Account 1",
  notifications: [
    {
      id: "n-h-eth-in",
      kind: "incoming",
      title: "You received 0.00134 ETH",
      body: "$1.93 arrived on Network B. It's already counted in your ETH total.",
      minsAgo: 120,
      unread: true,
      href: "/receipt?id=t-h-1",
    },
    {
      id: "n-h-arsenal",
      kind: "position",
      title: "Arsenal win EPL 2027 dipped to 70%",
      body: "Your Yes position is down $1.20 today.",
      minsAgo: 300,
      unread: true,
      href: "/market?id=m-arsenal",
    },
    {
      id: "n-h-chiefs",
      kind: "resolved",
      title: "Resolved: Chiefs win AFC West",
      body: "You won $18.40. It was paid to your balance automatically.",
      minsAgo: 3 * 1440 + 200,
      unread: false,
      href: "/receipt?id=t-h-4",
    },
  ],
  transactions: [
    { id: "t-h-1", kind: "receive", title: "Received ETH", detail: "0.00134 ETH · Network B", amountUsd: 1.93, direction: "in", minsAgo: 120 },
    { id: "t-h-2", kind: "predict", title: "Bought Yes · 49ers win 2027 title", detail: "245 shares at 24¢", amountUsd: 58.9, direction: "out", minsAgo: 1440 + 95 },
    { id: "t-h-3", kind: "swap", title: "Swapped USDC for DAI", detail: "Network A", amountUsd: 1.27, direction: "move", minsAgo: 1440 + 400 },
    { id: "t-h-4", kind: "payout", title: "Prediction paid out", detail: "Chiefs win AFC West", amountUsd: 18.4, direction: "in", minsAgo: 3 * 1440 + 200 },
    { id: "t-h-5", kind: "buy", title: "Bought ETH", detail: "Apple Pay · Network A", amountUsd: 5.0, direction: "in", minsAgo: 3 * 1440 + 610 },
    { id: "t-h-6", kind: "bridge", title: "Bridged ETH", detail: "Network A to Network B", amountUsd: 2.0, direction: "move", minsAgo: 4 * 1440 + 30 },
    { id: "t-h-7", kind: "swap", title: "Swap failed", detail: "Price moved too far. No funds left your wallet.", amountUsd: 1.86, direction: "move", minsAgo: 5 * 1440 + 90, failed: true },
    { id: "t-h-8", kind: "send", title: "Sent USDC", detail: "To 0x8f3c…a21c · Network A", amountUsd: 20.0, direction: "out", minsAgo: 6 * 1440 + 15 },
    { id: "t-h-9", kind: "receive", title: "Received USDC", detail: "From an exchange · Network A", amountUsd: 150.0, direction: "in", minsAgo: 7 * 1440 + 300 },
  ],
  stated: {
    totalUsd: 133.94,
    todayChangeUsd: -0.1,
    todayChangePct: -0.07,
    tokensUsd: 22.44,
  },
  predictions: [
    { id: "p-49ers", marketId: "m-49ers", market: "49ers win 2027 title", side: "Yes", marketPct: 24, valueUsd: 64.0, pnlUsd: 5.1 },
    { id: "p-arsenal", marketId: "m-arsenal", market: "Arsenal win EPL 2027", side: "Yes", marketPct: 70, valueUsd: 47.5, pnlUsd: -1.2 },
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
    // Unrequested airdrop with no market. Worth $0, so totals are unchanged.
    { symbol: "rewardpass", ticker: "RWD", name: "Reward pass: claim $5,000", valueUsd: 0, unverified: true },
  ],
  perps: null,
  watchlist: [],
  // Already counted in the position above, so confirming it only adds the entry to Activity.
  pendingTx: {
    id: "tx-arsenal",
    label: "Buying Yes · Arsenal",
    tx: {
      kind: "predict",
      title: "Bought Yes · Arsenal win EPL 2027",
      detail: "14.29 shares at 70¢",
      amountUsd: 10,
      direction: "out",
      gave: { label: "$10.00 from card", usd: 10 },
      got: { label: "14.29 Yes shares", usd: 10 },
      feeUsd: 0,
      networks: ["Network A"],
      why: "Your shares pay $1 each if Arsenal win. We covered the network fee.",
      next: { label: "See the market", href: "/market?id=m-arsenal" },
    },
  },
  signals: {
    txCount: 23,
    usualNetworks: ["Network A", "Network B"],
  },
  incident: null,
  checklist: null,
  usage: { buy: 6, predict: 9, swap: 4, send: 3, receive: 1 },
};

/** The Trader on a day that needs attention. STEADY_TRADER below is the same person with nothing at risk. */
const trader: MockAccount = {
  accountName: "Trading",
  notifications: [
    {
      id: "n-t-liq",
      kind: "position",
      title: "ETH short is near liquidation",
      body: "ETH is within 6% of your $1,520 liquidation price. Add margin or reduce the position.",
      minsAgo: 5,
      unread: true,
      href: "/position?id=perp-eth",
    },
    {
      id: "n-t-usdc-in",
      kind: "incoming",
      title: "You received 62 USDC on Network C",
      body: "$62.00 arrived. You don't usually use Network C, so it isn't usable as margin yet.",
      minsAgo: 40,
      unread: true,
      href: "/receipt?id=t-t-1",
    },
    {
      id: "n-t-btc",
      kind: "position",
      title: "BTC long is up $72.10",
      body: "BTC is at $48,237.49, up 1.54% today.",
      minsAgo: 180,
      unread: true,
      href: "/position?id=perp-btc",
    },
    {
      id: "n-t-lakers",
      kind: "resolved",
      title: "Resolved: Lakers beat Celtics",
      body: "You won $54.00. It was paid to your balance automatically.",
      minsAgo: 2 * 1440 + 60,
      unread: true,
      href: "/receipt?id=t-t-5",
    },
    {
      id: "n-t-eth-in",
      kind: "incoming",
      title: "You received 0.2 ETH",
      body: "$287.67 arrived on Network A.",
      minsAgo: 2 * 1440 + 500,
      unread: true,
      href: "/receipt?id=t-t-6",
    },
    {
      id: "n-t-sol",
      kind: "position",
      title: "SOL long closed in profit",
      body: "Your take profit closed it at $61.90. You made $31.20.",
      minsAgo: 5 * 1440 + 100,
      unread: false,
      href: "/receipt?id=t-t-9",
    },
  ],
  transactions: [
    { id: "t-t-1", kind: "receive", title: "Received USDC", detail: "62.00 USDC · Network C", amountUsd: 62.0, direction: "in", minsAgo: 40 },
    { id: "t-t-2", kind: "perp", title: "Opened ETH short · 10x", detail: "Size $1,000 · entry $1,392", amountUsd: 100.0, direction: "out", minsAgo: 200 },
    { id: "t-t-3", kind: "perp", title: "Opened BTC long · 5x", detail: "Size $2,500 · entry $46,900", amountUsd: 500.0, direction: "out", minsAgo: 1440 + 120 },
    { id: "t-t-4", kind: "predict", title: "Bought Yes · 49ers win 2027 title", detail: "1,050 shares at 24¢", amountUsd: 252.1, direction: "out", minsAgo: 1440 + 420 },
    { id: "t-t-5", kind: "payout", title: "Prediction paid out", detail: "Lakers beat Celtics", amountUsd: 54.0, direction: "in", minsAgo: 2 * 1440 + 60 },
    { id: "t-t-6", kind: "receive", title: "Received ETH", detail: "0.2 ETH · Network A", amountUsd: 287.67, direction: "in", minsAgo: 2 * 1440 + 500 },
    { id: "t-t-7", kind: "swap", title: "Swapped USDC for SOL", detail: "Network A", amountUsd: 84.3, direction: "move", minsAgo: 3 * 1440 + 45 },
    { id: "t-t-8", kind: "bridge", title: "Bridged USDC", detail: "Network A to Network B", amountUsd: 150.0, direction: "move", minsAgo: 4 * 1440 + 310 },
    { id: "t-t-9", kind: "perp", title: "Closed SOL long · 3x", detail: "Take profit at $61.90 · made $31.20", amountUsd: 231.2, direction: "in", minsAgo: 5 * 1440 + 100 },
    { id: "t-t-10", kind: "deposit", title: "Deposited to perps account", detail: "From USDC · Network A", amountUsd: 3000.0, direction: "move", minsAgo: 6 * 1440 + 200 },
  ],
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
        marginUsd: 500,
        stopLoss: 44500,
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
        marginUsd: 100,
        entryPrice: 1392,
        liqPrice: 1520,
        pnlUsd: -31.6,
        nearLiquidation: true,
      },
    ],
  },
  predictions: [
    { id: "p-49ers-t", marketId: "m-49ers", market: "49ers win 2027 title", side: "Yes", marketPct: 24, valueUsd: 300.0, pnlUsd: 47.9 },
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
  signals: {
    txCount: 412,
    usualNetworks: ["Network A", "Network B"],
  },
  incident: {
    id: "inc-perps-deposits",
    severity: "incident",
    title: "Perps deposits are delayed",
    minsAgo: 20,
    message: "Perps deposits delayed on Network A. Your funds are safe. Open positions are not affected.",
  },
  checklist: null,
  // Top 4 become the Trader shortcut row: Perps, Predict, Swap, Send.
  usage: { perps: 42, predict: 18, swap: 15, send: 9, bridge: 4, receive: 3, buy: 2, copy: 1 },
};

const fresh: MockAccount = {
  accountName: "Account 1",
  notifications: [],
  transactions: [],
  stated: { totalUsd: 0, todayChangeUsd: 0, todayChangePct: 0, tokensUsd: 0 },
  tokens: [],
  predictions: [],
  perps: null,
  watchlist: [],
  pendingTx: null,
  signals: { txCount: 0 },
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


// ---------- Receipts for the sample transactions ----------

/** The parts of a receipt the list does not show. Kept apart so the data above stays easy to read. */
const DETAILS: Record<string, Partial<TxDetails>> = {
  "t-h-1": { symbol: "eth", got: { label: "0.00134 ETH", usd: 1.93, network: "Network B" }, who: "0x91b2…40ce", networks: ["Network B"], feeUsd: 0, why: "The sender paid the fee. It's part of your ETH total, whichever network it is on." },
  "t-h-2": { gave: { label: "$58.90 from card", usd: 58.9 }, got: { label: "245 Yes shares", usd: 58.9 }, networks: ["Network A"], feeUsd: 0, why: "Each share pays $1 if the 49ers win. You can sell before then.", next: { label: "See the market", href: "/market?id=m-49ers" } },
  "t-h-3": { symbol: "dai", gave: { label: "1.28 USDC", usd: 1.28, network: "Network A" }, got: { label: "1.27 DAI", usd: 1.27, network: "Network A" }, networks: ["Network A"], feeUsd: 0.01, why: "Both were on Network A, so nothing had to move between networks." },
  "t-h-4": { got: { label: "18.40 USDC", usd: 18.4, network: "Network A" }, networks: ["Network A"], feeUsd: 0, why: "Winnings are paid out automatically. There was nothing to claim.", next: { label: "Find another market", href: "/explore?room=predict" } },
  "t-h-5": { symbol: "eth", gave: { label: "$5.02 with Apple Pay", usd: 5.02 }, got: { label: "0.00348 ETH", usd: 5, network: "Network A" }, networks: ["Network A"], feeUsd: 0.02, why: "The payment partner's fee was included in what you paid." },
  "t-h-6": { symbol: "eth", gave: { label: "0.00139 ETH", usd: 2, network: "Network A" }, got: { label: "0.00131 ETH", usd: 1.88, network: "Network B" }, networks: ["Network A", "Network B"], feeUsd: 0.12, why: "Same token, different network. Fees on Network B are lower." },
  "t-h-7": { symbol: "op", gave: { label: "3.00 OP", usd: 1.86, network: "Network B" }, networks: ["Network B"], feeUsd: 0, why: "The price moved more than your limit while it was running, so the network stopped it. Nothing left your wallet.", retry: "/swap?from=op&to=eth&amount=3" },
  "t-h-8": { symbol: "usdc", gave: { label: "20.00 USDC", usd: 20, network: "Network A" }, who: "0x8f3c…a21c", networks: ["Network A"], feeUsd: 0.05, why: "They received all 20.00 USDC. The fee came from your ETH.", next: { label: "Send again", href: "/send?to=0x8f3c9b1e4d2a7c6f0e5b3a9d8c7e6f5a4b3ca21c" } },
  "t-h-9": { symbol: "usdc", got: { label: "150.00 USDC", usd: 150, network: "Network A" }, who: "An exchange", networks: ["Network A"], feeUsd: 0, why: "The exchange paid the fee." },
  "t-t-1": { symbol: "usdc", got: { label: "62.00 USDC", usd: 62, network: "Network C" }, who: "0x5e77…b3f0", networks: ["Network C"], feeUsd: 0, why: "It arrived on a network you rarely use. You can still spend it, and the app moves it when needed.", next: { label: "Move it to Network A", href: "/swap?from=usdc&to=usdc&fromNetwork=Network+C&toNetwork=Network+A" } },
  "t-t-2": { gave: { label: "$100.00 margin", usd: 100 }, got: { label: "$1,000 ETH short at 10x", usd: 1000 }, networks: ["Network A"], feeUsd: 0.5, why: "The margin came from your perps account.", next: { label: "Manage position", href: "/position?id=perp-eth" } },
  "t-t-3": { gave: { label: "$500.00 margin", usd: 500 }, got: { label: "$2,500 BTC long at 5x", usd: 2500 }, networks: ["Network A"], feeUsd: 1.25, why: "The margin came from your perps account.", next: { label: "Manage position", href: "/position?id=perp-btc" } },
  "t-t-4": { gave: { label: "252.10 USDC", usd: 252.1, network: "Network A" }, got: { label: "1,050 Yes shares", usd: 252.1 }, networks: ["Network A"], feeUsd: 0.05, why: "Each share pays $1 if the 49ers win. You can sell before then.", next: { label: "See the market", href: "/market?id=m-49ers" } },
  "t-t-5": { got: { label: "54.00 USDC", usd: 54, network: "Network A" }, networks: ["Network A"], feeUsd: 0, why: "Winnings are paid out automatically. There was nothing to claim.", next: { label: "Find another market", href: "/explore?room=predict" } },
  "t-t-6": { symbol: "eth", got: { label: "0.2 ETH", usd: 287.67, network: "Network A" }, who: "0x2ab9…71d4", networks: ["Network A"], feeUsd: 0, why: "The sender paid the fee." },
  "t-t-7": { symbol: "sol", gave: { label: "84.55 USDC", usd: 84.55, network: "Network A" }, got: { label: "1.398 SOL", usd: 84.3, network: "Network S" }, networks: ["Network A", "Network S"], feeUsd: 0.25, why: "SOL lives on its own network, so the app moved it there in the same step." },
  "t-t-8": { symbol: "usdc", gave: { label: "150.12 USDC", usd: 150.12, network: "Network A" }, got: { label: "150.00 USDC", usd: 150, network: "Network B" }, networks: ["Network A", "Network B"], feeUsd: 0.12, why: "Same token, different network. Fees on Network B are lower." },
  "t-t-9": { got: { label: "$231.20 to your perps account", usd: 231.2 }, networks: ["Network A"], feeUsd: 0.6, why: "Your take profit price was reached, so it closed by itself.", next: { label: "Look at SOL", href: "/token/sol" } },
  "t-t-10": { symbol: "usdc", gave: { label: "3,000.00 USDC", usd: 3000, network: "Network A" }, got: { label: "$3,000.00 in your perps account", usd: 3000 }, networks: ["Network A"], feeUsd: 0.05, why: "It still counts in your balance. It is set aside so you can open positions." },
};
for (const a of [holder, trader]) a.transactions = a.transactions.map((t) => ({ ...t, ...DETAILS[t.id] }));

/**
 * The same Trader with nothing at risk. The ETH short has twice the margin, taken from
 * free cash in the perps account, so every total stays the same.
 */
export const STEADY_TRADER: MockAccount = {
  ...trader,
  incident: null,
  notifications: trader.notifications.filter((n) => n.id !== "n-t-liq"),
  perps: trader.perps && {
    ...trader.perps,
    positions: trader.perps.positions.map((p) => (p.id === "perp-eth" ? { ...p, leverage: 5, marginUsd: 200, liqPrice: 1652, nearLiquidation: false } : p)),
  },
  transactions: trader.transactions.map((t) =>
    t.id === "t-t-2"
      ? { ...t, title: "Opened ETH short · 5x", amountUsd: 200, gave: { label: "$200.00 margin", usd: 200 }, got: { label: "$1,000 ETH short at 5x", usd: 1000 } }
      : t,
  ),
};

/** Every token symbol that has a /token/[symbol] page. */
export const ALL_TOKEN_SYMBOLS = ALL_MARKETS.map((m) => m.symbol);
