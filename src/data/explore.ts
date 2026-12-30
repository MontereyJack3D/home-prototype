/**
 * Sample data for Explore. Every trader, site and market here is made up.
 *
 * Explore has four rooms, each named for what you do there. A new product joins
 * a room; it never adds a fifth. An item lives in one room only.
 */

import type { UserState } from "@/data/mock";
import type { MarketInfo } from "@/lib/market";

export type RoomId = "foryou" | "trade" | "predict" | "follow" | "visit";

export const ROOMS: { id: RoomId; label: string }[] = [
  { id: "foryou", label: "For you" },
  { id: "trade", label: "Trade" },
  { id: "predict", label: "Predict" },
  { id: "follow", label: "Follow" },
  { id: "visit", label: "Visit" },
];

export const isRoom = (s: string | null): s is RoomId => ROOMS.some((r) => r.id === s);

// ---------- For you: what you can do with a token you hold ----------

export type IdeaKind = "swap" | "earn" | "vote" | "send" | "predict" | "spend";

export type Idea = {
  id: string;
  kind: IdeaKind;
  title: string;
  /** What you get, in one line. */
  body: string;
  /** The catch, said up front. */
  know: string;
  href: string;
};

const swap = (symbol: string): Idea => ({
  id: "swap",
  kind: "swap",
  title: "Swap it",
  body: symbol === "eth" ? "For digital dollars or another token" : "For ETH, digital dollars or another token",
  know: "The price can move before it completes",
  href: `/token/${symbol}`,
});
const send = (symbol: string): Idea => ({
  id: "send",
  kind: "send",
  title: "Send it",
  body: "To a friend, or another wallet of yours",
  know: "Sends can't be undone",
  href: `/token/${symbol}`,
});
const lend = (symbol: string): Idea => ({
  id: "lend",
  kind: "earn",
  title: "Lend it",
  body: "Earn a rate that changes daily",
  know: "You could lose it if the lending site fails",
  href: `/explore?room=visit&job=earn&with=${symbol}`,
});

const IDEAS: Record<string, Idea[]> = {
  eth: [
    swap("eth"),
    send("eth"),
    { id: "stake", kind: "earn", title: "Stake it", body: "Earn about 3% a year in ETH", know: "Getting it back can take a few days", href: "/token/eth" },
  ],
  op: [
    swap("op"),
    lend("op"),
    { id: "vote", kind: "vote", title: "Vote with it", body: "Have a say in how Optimism is run", know: "Your OP stays in your wallet", href: "/explore?room=visit&job=vote&with=op" },
  ],
  usdc: [
    { id: "earn", kind: "earn", title: "Earn on it", body: "Move it to your Money account", know: "The rate can change at any time", href: "/money" },
    { id: "predict", kind: "predict", title: "Predict with it", body: "Buy shares in a real-world outcome", know: "You can lose what you put in", href: "/explore?room=predict" },
    send("usdc"),
  ],
};

/** Up to three things to do with a token, most useful first. */
export const ideasFor = (symbol: string): Idea[] => IDEAS[symbol] ?? [swap(symbol), send(symbol)];

// ---------- For you: picks ----------

export type Pick = {
  id: string;
  room: Exclude<RoomId, "foryou">;
  /** Always shown, and always about this person. No reason, no pick. */
  because: string;
  title: string;
  body: string;
  cta: string;
  href: string;
};

/** Three at most, then the page ends. */
export const MAX_PICKS = 3;

export const PICKS: Record<Exclude<UserState, "new">, Pick[]> = {
  holder: [
    { id: "pk-nfc", room: "predict", because: "You hold 49ers win 2027 title", title: "49ers reach the title game", body: "38% chance. A Yes share costs 38¢ and pays $1.", cta: "See market", href: "/explore?room=predict&open=m-nfc" },
    { id: "pk-link", room: "trade", because: "You hold LINK", title: "LINK is up 3.3% this week", body: "You hold $2.41 of it. See the chart before you decide.", cta: "See LINK", href: "/token/link" },
    { id: "pk-maya", room: "follow", because: "You buy sports predictions", title: "Maya trades them too", body: "Steady for 8 months. Worst drop: 9%.", cta: "See Maya", href: "/explore?room=follow&open=maya" },
  ],
  trader: [
    { id: "pk-rio", room: "follow", because: "You're long BTC", title: "Rio opened the same trade", body: "Long BTC at 3x. You're at 5x.", cta: "See Rio", href: "/explore?room=follow&open=rio" },
    { id: "pk-gold", room: "trade", because: "Everything you hold moves with crypto", title: "Gold, as a token", body: "Up 0.4% today. It often moves on its own path.", cta: "See gold", href: "/explore?room=trade&kind=rwa" },
    { id: "pk-rate", room: "predict", because: "Rate news moves your BTC long", title: "Rate cut by March?", body: "61% chance. Worth knowing even if you don't buy.", cta: "See market", href: "/explore?room=predict&open=m-rate" },
  ],
};

/** A new wallet has nothing to personalize from, so it gets three plain starts. */
export const STARTS: Pick[] = [
  { id: "st-save", room: "visit", because: "Good if you want to go slow", title: "Hold digital dollars", body: "Stays close to $1 and can earn a rate.", cta: "Start", href: "/onboarding/save" },
  { id: "st-trade", room: "trade", because: "Good if you came for crypto", title: "Buy your first token", body: "Start with as little as $10.", cta: "Start", href: "/onboarding/trade" },
  { id: "st-predict", room: "predict", because: "Good if you follow the news or sports", title: "Make a prediction", body: "You can only lose what you put in.", cta: "Start", href: "/onboarding/predict" },
];

// ---------- Trade ----------

export type TradeKind = "all" | "crypto" | "rwa" | "perps";
export const TRADE_KINDS: { id: TradeKind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "crypto", label: "Crypto" },
  { id: "rwa", label: "RWAs" },
  { id: "perps", label: "Perps" },
];

export type Rwa = { symbol: string; ticker: string; name: string; what: string; priceUsd: number; changePct: number };
export const RWAS: Rwa[] = [
  { symbol: "rwa-gold", ticker: "GLD", name: "Gold", what: "1 token = 1 troy ounce", priceUsd: 3987.2, changePct: 0.42 },
  { symbol: "rwa-tbill", ticker: "TB", name: "US Treasury bills", what: "Short-term government debt", priceUsd: 107.64, changePct: 0.01 },
  { symbol: "rwa-500", ticker: "500", name: "Large US companies", what: "Follows 500 companies", priceUsd: 684.11, changePct: -0.36 },
];

export const PERP_SYMBOLS = ["btc", "eth", "sol"];

/** A token whose name matches an action. Shows that search puts the action first. */
export const LOOKALIKE: MarketInfo = {
  symbol: "send",
  ticker: "SEND",
  name: "Send",
  priceUsd: 0.01,
  changePct: { "1H": 0.1, "1D": 0.65, "1W": -4.2, "1M": -11.8, "1Y": -62.3 },
  marketCapUsd: 4_100_000,
  volume24hUsd: 62_000,
  supply: 410_000_000,
  athUsd: 0.09,
  about: "A small token that shares its name with an action. It has nothing to do with sending.",
  networks: ["Network B"],
};

// ---------- Predict ----------

export type Topic = "Sports" | "Crypto" | "Economy" | "Culture";
export const TOPICS: ("All" | Topic)[] = ["All", "Sports", "Crypto", "Economy", "Culture"];

export type PredictionMarket = {
  id: string;
  topic: Topic;
  question: string;
  yesCents: number;
  closes: string;
  volume: string;
  /** How it is decided, in one line. */
  settles: string;
};

export const PREDICTIONS: PredictionMarket[] = [
  { id: "m-nfc", topic: "Sports", question: "49ers reach the title game?", yesCents: 38, closes: "Closes Jan 24", volume: "$2.1M traded", settles: "Yes if they win the conference final" },
  { id: "m-rate", topic: "Economy", question: "Rate cut by March?", yesCents: 61, closes: "Closes Mar 18", volume: "$8.4M traded", settles: "Yes if the central bank lowers its rate" },
  { id: "m-btc", topic: "Crypto", question: "BTC above $60,000 by June?", yesCents: 44, closes: "Closes Jun 30", volume: "$5.7M traded", settles: "Yes if it trades above $60,000 on any day" },
  { id: "m-film", topic: "Culture", question: "Animated film wins best picture?", yesCents: 6, closes: "Closes Mar 14", volume: "$640K traded", settles: "Yes if an animated film takes the award" },
];

// ---------- Follow ----------

export type Trader = {
  id: string;
  name: string;
  focus: string;
  months: number;
  /** Return over the last 90 days. */
  returnPct: number;
  /** Largest fall from a high in the same period. Shown as prominently as the return. */
  worstDropPct: number;
  copiers: number;
};

/** Already in rank order: steadiest first, not biggest return first. */
export const TRADERS: Trader[] = [
  { id: "maya", name: "Maya", focus: "Sports predictions", months: 8, returnPct: 14, worstDropPct: 9, copiers: 1204 },
  { id: "rio", name: "Rio", focus: "BTC and ETH", months: 14, returnPct: 22, worstDropPct: 16, copiers: 3310 },
  { id: "june", name: "June", focus: "Smaller tokens", months: 5, returnPct: 71, worstDropPct: 48, copiers: 902 },
];

export type LiveTrade = { id: string; traderId: string; verb: "Bought" | "Sold"; symbol: string; amountUsd: number; ago: string; note?: string };
export const LIVE: LiveTrade[] = [
  { id: "l1", traderId: "rio", verb: "Bought", symbol: "eth", amountUsd: 1200, ago: "4m", note: "Adding after a slow week. Out below $1,380." },
  { id: "l2", traderId: "june", verb: "Bought", symbol: "link", amountUsd: 420, ago: "18m" },
  { id: "l3", traderId: "rio", verb: "Sold", symbol: "sol", amountUsd: 640, ago: "1h", note: "Taking half off." },
];

// ---------- Visit ----------

export type Job = "swap" | "earn" | "vote" | "collect";
export const JOBS: { id: Job; label: string }[] = [
  { id: "swap", label: "Swap" },
  { id: "earn", label: "Lend and earn" },
  { id: "vote", label: "Vote" },
  { id: "collect", label: "Collect" },
];

export type Site = { id: string; name: string; host: string; job: Job; what: string };
export const SITES: Site[] = [
  { id: "pond", name: "Pondswap", host: "pondswap.example", job: "swap", what: "Swap tokens at the best price it finds" },
  { id: "harbor", name: "Harbor Lend", host: "harborlend.example", job: "earn", what: "Lend tokens and earn a changing rate" },
  { id: "townhall", name: "Townhall", host: "townhall.example", job: "vote", what: "Vote with governance tokens like OP" },
  { id: "easel", name: "Easel", host: "easel.example", job: "collect", what: "Buy and sell digital art" },
];

export type SiteAccess = {
  siteId: string;
  lastUsed: string;
  access: string;
  /** The site can spend a token without asking again. */
  canSpend?: boolean;
};

export const USED_SITES: Record<UserState, SiteAccess[]> = {
  new: [],
  holder: [
    { siteId: "pond", lastUsed: "Yesterday", access: "Can see your address" },
    { siteId: "harbor", lastUsed: "3 weeks ago", access: "Can spend your DAI, no limit", canSpend: true },
  ],
  trader: [
    { siteId: "harbor", lastUsed: "Today", access: "Can spend up to 500 USDC", canSpend: true },
    { siteId: "pond", lastUsed: "Yesterday", access: "Can see your address" },
    { siteId: "easel", lastUsed: "2 months ago", access: "Can see your address" },
  ],
};
