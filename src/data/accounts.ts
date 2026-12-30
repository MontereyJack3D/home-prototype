/**
 * Accounts, the Money account and the card for each demo user. All sample data.
 *
 * The first account is the one the prototype has always opened on. Its numbers
 * are in mock.ts and never change. The Money account belongs to the person, not
 * to one account, so it is counted once.
 */
import { MOCK, STEADY_TRADER, type MockAccount, type Token, type TraderDay, type Transaction, type UserState } from "@/data/mock";
import { EVM_ADDRESS } from "@/lib/market";

export type AccountSeed = { id: string; name: string; address: string; base: MockAccount };

const empty: MockAccount = {
  accountName: "",
  notifications: [],
  transactions: [],
  stated: { totalUsd: 0, todayChangeUsd: 0, todayChangePct: 0, tokensUsd: 0 },
  tokens: [],
  predictions: [],
  perps: null,
  watchlist: [],
  pendingTx: null,
  incident: null,
  checklist: null,
  usage: {},
};
export const EMPTY_ACCOUNT = empty;

function savings(tokens: Token[], change: [number, number], transactions: Transaction[]): MockAccount {
  const total = tokens.reduce((a, t) => a + Math.round(t.valueUsd * 100), 0) / 100;
  return {
    ...empty,
    tokens,
    transactions,
    stated: { totalUsd: total, todayChangeUsd: change[0], todayChangePct: change[1], tokensUsd: total },
    signals: { txCount: 4, usualNetworks: ["Network A", "Network B"] },
  };
}

const ACCOUNTS: Record<UserState, AccountSeed[]> = {
  new: [{ id: "main", name: "Account 1", address: EVM_ADDRESS, base: MOCK.new }],
  holder: [
    { id: "main", name: "Account 1", address: EVM_ADDRESS, base: MOCK.holder },
    {
      id: "savings",
      name: "Savings",
      address: "0x3d90b7f2c86e14a5d0732be98f61c4a7e25d8b19",
      // Dollars on a network with no ETH there: shows the app paying a fee from the token being sent.
      base: savings(
        [
          { symbol: "usdc", ticker: "USDC", name: "USD Coin", valueUsd: 210.5, networks: [{ network: "Network B", valueUsd: 210.5, amount: "210.50" }] },
          { symbol: "btc", ticker: "BTC", name: "Bitcoin", valueUsd: 96.47, networks: [{ network: "Network A", valueUsd: 96.47, amount: "0.00200" }] },
        ],
        [1.46, 0.48],
        [
          { id: "t-hs-1", kind: "receive", title: "Received USDC", detail: "From Account 1 · Network B", amountUsd: 60, direction: "in", minsAgo: 9 * 1440, symbol: "usdc", got: { label: "60.00 USDC", usd: 60, network: "Network B" }, who: "Account 1", networks: ["Network B"], feeUsd: 0, why: "A move between your own accounts." },
          { id: "t-hs-2", kind: "buy", title: "Bought BTC", detail: "Bank · Network A", amountUsd: 95, direction: "in", minsAgo: 31 * 1440, symbol: "btc", gave: { label: "$95.10 from bank", usd: 95.1 }, got: { label: "0.00200 BTC", usd: 95, network: "Network A" }, networks: ["Network A"], feeUsd: 0.1, why: "Bank transfers cost the least, and take the longest." },
        ],
      ),
    },
    { id: "third", name: "Travel", address: "0xb41f6a08d92c57e3f1846b0ca97d25e83f60c7d4", base: empty },
  ],
  trader: [
    { id: "main", name: "Trading", address: EVM_ADDRESS, base: MOCK.trader },
    {
      id: "savings",
      name: "Savings",
      address: "0x58c2e1f907ab36d4c9e80b7a1365fd2ce4907b8a",
      base: savings(
        [
          { symbol: "eth", ticker: "ETH", name: "Ethereum", valueUsd: 1725.98, networks: [{ network: "Network A", valueUsd: 1725.98, amount: "1.19997" }] },
          { symbol: "usdc", ticker: "USDC", name: "USD Coin", valueUsd: 640, networks: [{ network: "Network B", valueUsd: 640, amount: "640.00" }] },
        ],
        [3.62, 0.15],
        [
          { id: "t-ts-1", kind: "receive", title: "Received ETH", detail: "From Trading · Network A", amountUsd: 1180, direction: "in", minsAgo: 12 * 1440, symbol: "eth", got: { label: "0.82038 ETH", usd: 1180, network: "Network A" }, who: "Trading", networks: ["Network A"], feeUsd: 0, why: "A move between your own accounts." },
        ],
      ),
    },
    { id: "third", name: "Spare", address: "0xe07d4b9152ac83f60db7e1295c3a48f6b1d20e9c", base: empty },
  ],
};

const STEADY_ACCOUNTS = ACCOUNTS.trader.map((a) => (a.id === "main" ? { ...a, base: STEADY_TRADER } : a));

/** The sample accounts one demo user starts with. Only the Trader changes with the day. */
export const sampleAccounts = (state: UserState, day: TraderDay): AccountSeed[] => (state === "trader" && day === "steady" ? STEADY_ACCOUNTS : ACCOUNTS[state]);

// ---------- Money ----------

export type Purchase = { id: string; shop: string; usd: number; when: string };
export type CardState = { frozen: boolean; limitUsd: number; spendFrom: "money" | "usdc"; last4: string };

export type MoneySeed = {
  balanceUsd: number;
  earnedMonthUsd: number;
  /** Earned in each of the last weeks, oldest first. */
  weeks: number[];
  card: CardState | null;
  purchases: Purchase[];
};

export const MONEY: Record<UserState, MoneySeed> = {
  new: { balanceUsd: 0, earnedMonthUsd: 0, weeks: [], card: null, purchases: [] },
  holder: { balanceUsd: 86.2, earnedMonthUsd: 0.29, weeks: [0.06, 0.07, 0.08, 0.08], card: null, purchases: [] },
  trader: {
    balanceUsd: 1850,
    earnedMonthUsd: 6.12,
    weeks: [1.38, 1.49, 1.58, 1.67],
    card: { frozen: false, limitUsd: 500, spendFrom: "money", last4: "0000" },
    purchases: [
      { id: "c1", shop: "Corner Bakery", usd: 8.4, when: "Today" },
      { id: "c2", shop: "City Transit", usd: 2.9, when: "Yesterday" },
      { id: "c3", shop: "Grocery store", usd: 46.18, when: "2 days ago" },
      { id: "c4", shop: "Bookshop", usd: 19, when: "5 days ago" },
    ],
  },
};

// ---------- People ----------

export type Contact = { id: string; name: string; address: string };
export const CONTACTS: Record<UserState, Contact[]> = {
  new: [],
  holder: [
    { id: "c-sam", name: "Sam", address: "0x6b2f80c1d94e7a35f0b8c2e617d93a4f5e08b7c3" },
    { id: "c-ana", name: "Ana", address: "0x17e4c9a0b365f28d7c1e94b0fa6352d8e9c07b41" },
  ],
  trader: [
    { id: "c-sam", name: "Sam", address: "0x6b2f80c1d94e7a35f0b8c2e617d93a4f5e08b7c3" },
    { id: "c-desk", name: "My exchange", address: "0xa95d03f7e1c8462b9f07d5ae3180cb74f26e91d0" },
  ],
};

/** Sent to before, but not saved as a contact. */
export const RECENT_ADDRESS = "0x8f3c9b1e4d2a7c6f0e5b3a9d8c7e6f5a4b3ca21c";
/** Same first and last characters as RECENT_ADDRESS, different middle. A common trick. */
export const LOOKALIKE_ADDRESS = "0x8f3c02d7b85e1a94c6f3e07b219dd4508ef1a21c";
export const RECENTS: Record<UserState, string[]> = { new: [], holder: [RECENT_ADDRESS], trader: [RECENT_ADDRESS] };
