import { DEFAULT_SIGNALS, type Signals, type Suggestion, type UserState } from "@/data/mock";
import type { Portfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";

/**
 * Rule-based suggestion ranker.
 *
 * Every rule has a trigger over the account's mock data. Home has two slots:
 * safety rules that fire show right under the balance (top one first, the rest
 * one tap away), and the top growth rule shows after the token list. Within a
 * type, the lower `rank` wins. "Not now" mutes a growth rule for 14 days; safety rules
 * cannot be muted. Growth rules stay quiet in a user's first session, except
 * the one that helps them make a first move.
 */

export type SuggestionType = "safety" | "growth";
type Vars = Record<string, string>;

export type SuggestionContext = {
  state: UserState;
  p: Portfolio;
  signals: Signals;
  /** This person started with an empty wallet in this demo. */
  firstSession: boolean;
};

export type Evaluation = { fires: true; why: string; vars: Vars } | { fires: false; why: string };

export type SuggestionRule = {
  id: string;
  /** Short name for Demo controls. */
  name: string;
  states: UserState[];
  type: SuggestionType;
  /** What the card says plainly: swap, bridge, leverage and so on. */
  kind: Suggestion["kind"];
  /** Lower ranks first, within its type. */
  rank: number;
  /** What this suggestion is meant to move. */
  metric: string;
  trigger: (ctx: SuggestionContext) => Evaluation;
  copy: (v: Vars) => { title: string; body: string };
  cta: string;
  href: (v: Vars) => string;
  /** Values used when Demo controls forces a rule whose trigger does not fire. */
  sample: Vars;
  /** Growth rules are off in the first session unless this is set. */
  firstSession?: boolean;
};

const hit = (why: string, vars: Vars = {}): Evaluation => ({ fires: true, why, vars });
const miss = (why: string): Evaluation => ({ fires: false, why });
const usd = (n: number) => formatUsd(n);
const ALL: UserState[] = ["new", "holder", "trader"];
const STABLES = new Set(["usdc", "usdt", "dai"]);
const DUST_USD = 1;
const MOVE_PCT = 5;
const PROFIT_USD = 50;
const CARD_MIN_USD = 100;

export const RULES: SuggestionRule[] = [
  // ---------- Safety: always first ----------
  {
    id: "revoke-approvals",
    name: "Revoke risky approvals",
    states: ALL,
    type: "safety",
    kind: "safety",
    rank: 1,
    metric: "risky_approvals_revoked",
    trigger: ({ signals }) => {
      const a = signals.riskyApprovals;
      if (a.length === 0) return miss("No risky approvals");
      return hit(a.length === 1 ? "1 approval to an unverified contract" : `${a.length} approvals to unverified contracts`, {
        n: String(a.length),
        spender: a[0].spender,
        token: a[0].token,
      });
    },
    copy: (v) => ({
      title: v.n === "1" ? "Revoke a risky approval" : `Revoke ${v.n} risky approvals`,
      body: `${v.spender} can still move your ${v.token}. Revoking takes one approval and a small network fee.`,
    }),
    cta: "Review approvals",
    href: () => "/security?see=approvals",
    sample: { n: "1", spender: "0x4c1d…9e07 (unverified)", token: "USDC" },
  },
  {
    id: "backup-phrase",
    name: "Back up recovery phrase",
    states: ALL,
    type: "safety",
    kind: "safety",
    rank: 2,
    metric: "backup_completed",
    trigger: ({ signals, p }) => {
      const checklistSaysDone = p.checklist?.find((c) => c.id === "backup")?.done ?? true;
      return signals.recoveryPhraseBackedUp && checklistSaysDone
        ? miss("Recovery phrase is backed up")
        : hit("Recovery phrase not backed up");
    },
    copy: () => ({
      title: "Back up your recovery phrase",
      body: "If you lose this device, your recovery phrase is the only way back into your wallet. It takes about 2 minutes.",
    }),
    cta: "Back up now",
    href: () => "/security?see=phrase",
    sample: {},
  },
  {
    id: "near-liquidation",
    name: "Near liquidation",
    states: ["trader"],
    type: "safety",
    kind: "safety",
    rank: 3,
    metric: "liquidations_avoided",
    trigger: ({ p }) => {
      const pos = p.perps?.positions.find((x) => x.nearLiquidation);
      if (!pos) return miss("No position within 6% of liquidation");
      return hit(`${pos.asset} ${pos.side.toLowerCase()} is within 6% of liquidation`, {
        id: pos.id,
        asset: pos.asset,
        side: pos.side.toLowerCase(),
        liq: usd(pos.liqPrice),
      });
    },
    copy: (v) => ({
      title: `Your ${v.asset} ${v.side} is close to liquidation`,
      body: `${v.asset} is within 6% of your ${v.liq} liquidation price. Add margin or reduce the position to lower the risk.`,
    }),
    cta: "Manage position",
    href: (v) => `/position?id=${v.id}&do=margin`,
    sample: { id: "perp-eth", asset: "ETH", side: "short", liq: "$1,520.00" },
  },

  // ---------- Growth ----------
  {
    id: "funded-no-first-tx",
    name: "Funded, no first transaction",
    states: ["new"],
    type: "growth",
    kind: "setup",
    rank: 10,
    metric: "first_tx_conversion",
    firstSession: true,
    trigger: ({ p, signals }) => {
      if (p.totals.totalUsd <= 0) return miss("Wallet has no funds yet");
      if (signals.txCount > 0) return miss("Already made a transaction");
      return hit("Has funds but no transactions", { total: usd(p.totals.totalUsd) });
    },
    copy: (v) => ({
      title: `Your ${v.total} has arrived`,
      body: "Pick a first move: save in dollars, buy a token or make a prediction. Each takes about a minute.",
    }),
    cta: "Choose a first move",
    href: () => "/explore",
    sample: { total: "$50.00" },
  },
  {
    id: "unexpected-network",
    name: "Funds on an unexpected network",
    states: ["holder", "trader"],
    type: "growth",
    kind: "bridge",
    rank: 20,
    metric: "stranded_funds_moved",
    trigger: ({ p, signals }) => {
      for (const t of p.tokens) {
        if (t.assumedNetwork) continue;
        const odd = t.networks?.find((n) => !signals.usualNetworks.includes(n.network));
        if (odd)
          return hit(`${t.ticker} on ${odd.network}, which this account rarely uses`, {
            symbol: t.symbol,
            ticker: t.ticker,
            network: odd.network,
            value: usd(odd.valueUsd),
            usual: signals.usualNetworks[0],
          });
      }
      return miss("All funds are on networks this account uses");
    },
    copy: (v) => ({
      title: `${v.value} of ${v.ticker} is on ${v.network}`,
      body: `You don't usually use ${v.network}. Move it to ${v.usual} so it's ready when you need it. This is a bridge, so a small fee applies.`,
    }),
    cta: "Review bridge",
    href: (v) => `/swap?from=${v.symbol}&to=${v.symbol}&fromNetwork=${encodeURIComponent(v.network)}&toNetwork=${encodeURIComponent(v.usual)}`,
    sample: { symbol: "usdc", ticker: "USDC", network: "Network C", value: "$62.00", usual: "Network A" },
  },
  {
    id: "claim-winnings",
    name: "Use a prediction payout",
    states: ["holder", "trader"],
    type: "growth",
    kind: "general",
    rank: 25,
    metric: "winnings_used",
    trigger: ({ signals }) => {
      const c = signals.claimable[0];
      if (!c) return miss("No winning prediction yet");
      return hit(`${c.market} resolved Yes`, { market: c.market, payout: usd(c.payoutUsd) });
    },
    copy: (v) => ({
      title: `You won: ${v.market}`,
      body: `${v.payout} is in your balance as USDC. Nothing to claim. See what you can do with it.`,
    }),
    cta: "See my options",
    href: () => "/explore?with=usdc",
    sample: { market: "Arsenal win EPL 2027", payout: "$67.86" },
  },
  {
    id: "stop-loss",
    name: "Set a stop loss",
    states: ["trader"],
    type: "growth",
    kind: "leverage",
    rank: 30,
    metric: "stop_loss_adoption",
    trigger: ({ p }) => {
      const pos = p.perps?.positions.find((x) => x.stopLoss === undefined);
      if (!pos) return miss("Every open position has a stop loss");
      return hit(`${pos.asset} ${pos.side.toLowerCase()} has no stop loss`, {
        id: pos.id,
        asset: pos.asset,
        side: pos.side.toLowerCase(),
        lev: String(pos.leverage),
      });
    },
    copy: (v) => ({
      title: `Set a stop loss on your ${v.asset} ${v.side}`,
      body: `Your ${v.lev}x position has no stop loss. One closes it automatically if the price moves against you, so a bad move costs less.`,
    }),
    cta: "Set stop loss",
    href: (v) => `/position?id=${v.id}&do=stop`,
    sample: { id: "perp-eth", asset: "ETH", side: "short", lev: "10" },
  },
  {
    id: "starred-moved",
    name: `Starred asset moved over ${MOVE_PCT}%`,
    states: ["trader"],
    type: "growth",
    kind: "general",
    rank: 40,
    metric: "watchlist_reengagement",
    trigger: ({ p }) => {
      const w = [...p.watchlist]
        .sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct))
        .find((x) => Math.abs(x.changePct) > MOVE_PCT);
      if (!w) return miss(`No starred asset moved more than ${MOVE_PCT}% today`);
      return hit(`${w.ticker} moved ${w.changePct.toFixed(1)}% today`, {
        ticker: w.ticker,
        dir: w.changePct > 0 ? "up" : "down",
        pct: `${Math.abs(w.changePct).toFixed(1)}%`,
      });
    },
    copy: (v) => ({
      title: `${v.ticker} is ${v.dir} ${v.pct} today`,
      body: `You starred ${v.ticker}. A move this size is worth a look before you trade.`,
    }),
    cta: "View price",
    href: (v) => `/token/${v.ticker.toLowerCase()}`,
    sample: { ticker: "SOL", dir: "up", pct: "6.2%" },
  },
  {
    id: "use-a-token",
    name: "Things to do with a token you hold",
    states: ["holder"],
    type: "growth",
    kind: "general",
    rank: 45,
    metric: "action_after_suggestion",
    trigger: ({ p }) => {
      // ETH and stablecoins have their own rules. This is for the token people buy and then leave.
      const t = p.tokens.find((x) => x.symbol !== "eth" && !STABLES.has(x.symbol) && !x.unverified && x.valueUsd >= 2);
      if (!t) return miss("No other token worth $2 or more");
      return hit(`Holds ${usd(t.valueUsd)} of ${t.ticker} and hasn't used it`, { symbol: t.symbol, ticker: t.ticker, value: usd(t.valueUsd) });
    },
    copy: (v) => ({
      title: `What you can do with your ${v.ticker}`,
      body: v.symbol === "op" ? "Swap it, lend it, or vote with it. See what each one involves first." : "See your options, and what each one involves.",
    }),
    cta: "See my options",
    href: (v) => `/explore?with=${v.symbol}`,
    sample: { symbol: "op", ticker: "OP", value: "$4.83" },
  },
  {
    id: "idle-stable-to-musd",
    name: "Idle stablecoins to mUSD",
    states: ["holder", "trader"],
    type: "growth",
    kind: "swap",
    rank: 50,
    metric: "musd_conversion",
    trigger: ({ p }) => {
      const t = p.tokens.find((x) => STABLES.has(x.symbol) && x.note === "Idle");
      if (!t) return miss("No idle stablecoins");
      return hit(`${t.ticker} marked idle`, { symbol: t.symbol, ticker: t.ticker, value: usd(t.valueUsd) });
    },
    copy: (v) => ({
      title: `Your ${v.value} ${v.ticker} is sitting idle`,
      body: "Swap it to mUSD to earn in your Money account. This is a swap, so the rate and a small fee apply.",
    }),
    cta: "Review swap",
    href: (v) => `/money/add?token=${v.symbol}`,
    sample: { symbol: "dai", ticker: "DAI", value: "$1.27" },
  },
  {
    id: "profit-to-money",
    name: "Move profit to Money or cash out",
    states: ["holder", "trader"],
    type: "growth",
    kind: "general",
    rank: 55,
    metric: "profit_secured",
    trigger: ({ p }) => {
      const pnl = p.totals.openPnlUsd;
      if (pnl < PROFIT_USD) return miss(`Open profit ${usd(pnl)} is under ${usd(PROFIT_USD)}`);
      return hit(`Open profit ${usd(pnl)}`, { pnl: usd(pnl) });
    },
    copy: (v) => ({
      title: `You're up ${v.pnl} on open positions`,
      body: "Keep some of it: move profit to your Money account to earn on it, or cash out to your bank.",
    }),
    cta: "Move profit",
    href: () => "/money/add",
    sample: { pnl: "$88.40" },
  },
  {
    id: "stake-eth",
    name: "Stake ETH",
    states: ["holder", "trader"],
    type: "growth",
    kind: "stake",
    rank: 60,
    metric: "eth_staked",
    trigger: ({ p, signals }) => {
      const eth = p.tokens.find((t) => t.symbol === "eth");
      if (!eth || eth.valueUsd < 5) return miss("Holds less than $5 of ETH");
      if (signals.stakesEth) return miss("Already staking ETH");
      return hit(`Holds ${usd(eth.valueUsd)} of unstaked ETH`, { value: usd(eth.valueUsd) });
    },
    copy: (v) => ({
      title: `Earn on your ${v.value} of ETH`,
      body: "Staking lets your ETH earn about 3% a year. You can unstake any time, though getting it back can take a few days.",
    }),
    cta: "Review staking",
    href: () => "/stake",
    sample: { value: "$288.10" },
  },
  {
    id: "dust",
    name: "Clean up dust",
    states: ["holder"],
    type: "growth",
    kind: "swap",
    rank: 70,
    metric: "dust_cleaned",
    trigger: ({ p }) => {
      // Unverified tokens are likely scams: never suggest swapping them, which would mean approving them.
      const dust = p.tokens.filter((t) => t.valueUsd < DUST_USD && !t.unverified);
      if (dust.length < 2) return miss(`Fewer than 2 tokens under ${usd(DUST_USD)}`);
      const total = dust.reduce((a, t) => a + t.valueUsd, 0);
      return hit(`${dust.length} tokens under ${usd(DUST_USD)}`, { n: String(dust.length), total: usd(total) });
    },
    copy: (v) => ({
      title: `Clean up ${v.n} tiny balances`,
      body: `${v.n} tokens are worth under $1 each, ${v.total} in all. Swap them into one token in a single step. This is a swap, and fees can take a big share of amounts this small.`,
    }),
    cta: "Review cleanup",
    href: () => "/batch-sell",
    sample: { n: "2", total: "$1.65" },
  },
  {
    id: "get-card",
    name: "Get the card",
    states: ["holder", "trader"],
    type: "growth",
    kind: "general",
    rank: 80,
    metric: "card_signups",
    trigger: ({ p, signals }) => {
      if (signals.hasCard) return miss("Already has a card");
      if (p.totals.totalUsd < CARD_MIN_USD) return miss(`Balance under ${usd(CARD_MIN_USD)}`);
      return hit(`No card, balance ${usd(p.totals.totalUsd)}`);
    },
    copy: () => ({
      title: "Spend your balance with a card",
      body: "Pay anywhere cards work, straight from your wallet. You choose which tokens it spends.",
    }),
    cta: "Get the card",
    href: () => "/money/card",
    sample: {},
  },
  {
    id: "post-trades",
    name: "Post your trades",
    states: ["trader"],
    type: "growth",
    kind: "general",
    rank: 90,
    metric: "social_posts",
    trigger: ({ p, signals }) => {
      if (signals.postsTrades) return miss("Already posts trades");
      if (signals.txCount < 50) return miss("Fewer than 50 trades");
      if (p.totals.openPnlUsd <= 0) return miss("Not in profit");
      return hit(`${signals.txCount} trades, in profit, not posting`);
    },
    copy: () => ({
      title: "Share your trades",
      body: "Post your trades so others can follow and copy them. You choose what is public, and balances stay private.",
    }),
    cta: "Set up sharing",
    href: () => "/share",
    sample: {},
  },
];

export const ruleById = (id: string) => RULES.find((r) => r.id === id);

/** Safety first, then rank. */
export const RANKED_RULES = [...RULES].sort(
  (a, b) => Number(b.type === "safety") - Number(a.type === "safety") || a.rank - b.rank,
);

export type RuleStatus = "fires" | "muted" | "other-state" | "first-session" | "no-trigger";

export type RuleResult = {
  rule: SuggestionRule;
  status: RuleStatus;
  why: string;
  vars: Vars;
};

export function buildContext(p: Portfolio): SuggestionContext {
  return {
    state: p.userState,
    p,
    signals: { ...DEFAULT_SIGNALS, ...p.signals },
    firstSession: p.firstSession,
  };
}

/** Every rule, in rank order, with whether and why it fires for this account. */
export function evaluateAll(ctx: SuggestionContext, isMuted: (id: string) => boolean): RuleResult[] {
  return RANKED_RULES.map((rule) => {
    if (!rule.states.includes(ctx.state))
      return { rule, status: "other-state", why: `Only for ${rule.states.join(", ")}`, vars: rule.sample };
    const e = rule.trigger(ctx);
    if (!e.fires) return { rule, status: "no-trigger", why: e.why, vars: rule.sample };
    if (rule.type === "growth" && ctx.firstSession && !rule.firstSession)
      return { rule, status: "first-session", why: "Growth suggestions wait until after the first session", vars: e.vars };
    if (rule.type === "growth" && isMuted(rule.id))
      return { rule, status: "muted", why: "Muted with Not now (14 days)", vars: e.vars };
    return { rule, status: "fires", why: e.why, vars: e.vars };
  });
}

export function toSuggestion(rule: SuggestionRule, vars: Vars): Suggestion & { href: string } {
  return {
    id: rule.id,
    type: rule.id,
    kind: rule.kind,
    cta: rule.cta,
    href: rule.href(vars),
    ...rule.copy(vars),
  };
}

export type HomeSlots = {
  /** Every safety rule that fires, top first. Home shows these right under the balance. */
  safety: (Suggestion & { href: string })[];
  /** The one growth card, at the bottom of Home after the token list. */
  growth: (Suggestion & { href: string }) | null;
};

/**
 * What Home shows. Safety and growth have separate slots: safety sits above
 * the fold under the balance, growth stays below holdings. A rule forced from
 * Demo controls takes its type's slot (and goes first among safety cards).
 */
export function pickSlots(results: RuleResult[], forcedId: string | null): HomeSlots {
  const forced = forcedId ? results.find((r) => r.rule.id === forcedId) : undefined;
  const firing = results.filter((r) => r.status === "fires" && r !== forced);
  const safety = firing.filter((r) => r.rule.type === "safety");
  const growth = firing.filter((r) => r.rule.type === "growth");
  if (forced) (forced.rule.type === "safety" ? safety : growth).unshift(forced);
  return {
    safety: safety.map((r) => toSuggestion(r.rule, r.vars)),
    growth: growth[0] ? toSuggestion(growth[0].rule, growth[0].vars) : null,
  };
}
