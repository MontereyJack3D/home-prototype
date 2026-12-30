/**
 * Sample data for Explore. Every trader, site and market here is made up.
 *
 * Explore has four rooms, each named for what you do there. A new product joins
 * a room; it never adds a fifth. An item lives in one room only.
 */

import { SHOP } from "@/data/shop";
import type { UserState } from "@/data/mock";
import { LOOKALIKE, RWA_MARKET } from "@/lib/market";

export { LOOKALIKE };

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
  href: `/swap?from=${symbol}`,
});
const send = (symbol: string): Idea => ({
  id: "send",
  kind: "send",
  title: "Send it",
  body: "To a friend, or another wallet of yours",
  know: "Sends can't be undone",
  href: `/send?token=${symbol}`,
});
const lend = (symbol: string): Idea => ({
  id: "lend",
  kind: "earn",
  title: "Lend it",
  body: "Earn a rate that changes daily",
  know: "You could lose it if the lending site fails",
  href: `/lend?token=${symbol}`,
});

const IDEAS: Record<string, Idea[]> = {
  eth: [
    swap("eth"),
    send("eth"),
    { id: "stake", kind: "earn", title: "Stake it", body: "Earn about 3% a year in ETH", know: "Getting it back can take a few days", href: "/stake" },
  ],
  op: [
    swap("op"),
    lend("op"),
    { id: "vote", kind: "vote", title: "Vote with it", body: "Have a say in how Optimism is run", know: "Your OP stays in your wallet", href: "/vote?token=op" },
  ],
  usdc: [
    { id: "earn", kind: "earn", title: "Earn on it", body: "Move it to your Money account", know: "The rate can change at any time", href: "/money/add?token=usdc" },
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
export const RWAS: Rwa[] = RWA_MARKET.map((m) => ({
  symbol: m.symbol,
  ticker: m.ticker,
  name: m.name,
  what: m.rwa!.what,
  priceUsd: m.priceUsd,
  changePct: m.changePct["1D"],
}));

export const PERP_SYMBOLS = ["btc", "eth", "sol"];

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
  /** False for markets that only show because someone holds them or is starting out. */
  listed?: boolean;
};

const ALL_PREDICTIONS: PredictionMarket[] = [
  { id: "m-49ers", topic: "Sports", question: "49ers win 2027 title", yesCents: 24, closes: "Closes Feb 14", volume: "$11.2M traded", settles: "Yes if they win the final", listed: false },
  { id: "m-arsenal", topic: "Sports", question: "Arsenal win EPL 2027", yesCents: 70, closes: "Closes May 23", volume: "$6.8M traded", settles: "Yes if they finish the season in first place", listed: false },
  { id: "m-nfc", topic: "Sports", question: "49ers reach the title game?", yesCents: 38, closes: "Closes Jan 24", volume: "$2.1M traded", settles: "Yes if they win the conference final" },
  { id: "m-rate", topic: "Economy", question: "Rate cut by March?", yesCents: 61, closes: "Closes Mar 18", volume: "$8.4M traded", settles: "Yes if the central bank lowers its rate" },
  { id: "m-btc", topic: "Crypto", question: "BTC above $60,000 by June?", yesCents: 44, closes: "Closes Jun 30", volume: "$5.7M traded", settles: "Yes if it trades above $60,000 on any day" },
  { id: "m-film", topic: "Culture", question: "Animated film wins best picture?", yesCents: 6, closes: "Closes Mar 14", volume: "$640K traded", settles: "Yes if an animated film takes the award" },
];

/** What the Predict room lists. */
export const PREDICTIONS = ALL_PREDICTIONS.filter((m) => m.listed !== false);
export const predictionById = (id: string) => ALL_PREDICTIONS.find((m) => m.id === id);
/** Chance for one side, 0 to 100. Also its price in cents. */
export const sideCents = (m: PredictionMarket, side: "Yes" | "No") => (side === "Yes" ? m.yesCents : 100 - m.yesCents);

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
  id: string;
  /** Null when a contract nobody has identified holds the permission. */
  siteId: string | null;
  /** Shown when there is no site. */
  spender?: string;
  lastUsed: string;
  access: string;
  /** The site can spend a token without asking again. */
  canSpend?: boolean;
  /** Ticker it can spend. */
  token?: string;
  risky?: boolean;
  /** Which account it sees. Left out means the main one. */
  accountId?: string;
};

/** Where every site starts. Changes are kept in the store, so Visit, Activity and Security always agree. */
export const USED_SITES: Record<UserState, SiteAccess[]> = {
  new: [],
  holder: [
    { id: "a-pond", siteId: "pond", lastUsed: "Yesterday", access: "Can see your address" },
    { id: "a-harbor", siteId: "harbor", lastUsed: "3 weeks ago", access: "Can spend your DAI, no limit", canSpend: true, token: "DAI" },
  ],
  trader: [
    { id: "a-harbor", siteId: "harbor", lastUsed: "Today", access: "Can spend up to 500 USDC", canSpend: true, token: "USDC" },
    { id: "a-pond", siteId: "pond", lastUsed: "Yesterday", access: "Can see your address" },
    { id: "a-easel", siteId: "easel", lastUsed: "2 months ago", access: "Can see your address" },
    // Old unlimited approval: makes "Revoke risky approvals" the Trader's top suggestion.
    { id: "a-unknown", siteId: null, spender: "0x4c1d…9e07 (unverified)", lastUsed: "11 months ago", access: "Can spend your USDC, no limit", canSpend: true, token: "USDC", risky: true },
  ],
};

export const siteById = (id: string | null) => [...SITES, SHOP].find((s) => s.id === id);
