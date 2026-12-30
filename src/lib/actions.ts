import { MOCK, type UsageCounts, type UserState } from "@/data/mock";
import {
  BridgeIcon,
  CandlesIcon,
  CashIcon,
  CopyIcon,
  DownloadIcon,
  LayersIcon,
  PlusIcon,
  QrIcon,
  ReceiveIcon,
  SavingsIcon,
  SendIcon,
  SwapIcon,
  TargetIcon,
  type IconComponent,
} from "@/components/icons";

export type ActionId =
  | "buy"
  | "sell"
  | "send"
  | "receive"
  | "bridge"
  | "swap"
  | "perps"
  | "predict"
  | "copy"
  | "money"
  | "scan"
  | "batchSell"
  | "import";

export type Action = {
  id: ActionId;
  label: string;
  /** Shorter label for the 4-button shortcut row. */
  short: string;
  description: string;
  icon: IconComponent;
  group: "Move tokens" | "Trade" | "Earn" | "Tools";
  /** Extra words people search for. */
  keywords?: string[];
  /** Screen the action opens. Every action has one. */
  href: string;
};

/** Needs a camera, so it stays off the extension. */
export const MOBILE_ONLY: ActionId[] = ["scan"];

/** The single action system. The + menu and the shortcut row both read from here. */
export const ACTIONS: Action[] = [
  { id: "buy", label: "Buy", short: "Buy", description: "Card, bank or Apple Pay", icon: PlusIcon, group: "Move tokens", keywords: ["add funds", "deposit", "top up", "purchase", "card", "bank"], href: "/buy" },
  { id: "sell", label: "Sell", short: "Sell", description: "Cash out to bank or card, any token, any network", icon: CashIcon, group: "Move tokens", keywords: ["cash out", "withdraw", "off ramp", "bank", "card"], href: "/sell" },
  { id: "send", label: "Send", short: "Send", description: "To an address, contact or username", icon: SendIcon, group: "Move tokens", keywords: ["transfer", "pay"], href: "/send" },
  { id: "receive", label: "Receive", short: "Receive", description: "Show your address or QR code", icon: ReceiveIcon, group: "Move tokens", keywords: ["deposit", "address", "qr", "get paid"], href: "/receive" },
  { id: "bridge", label: "Bridge", short: "Bridge", description: "Move tokens to another network", icon: BridgeIcon, group: "Move tokens", keywords: ["move", "network", "chain", "transfer"], href: "/swap?mode=bridge" },
  { id: "swap", label: "Swap", short: "Swap", description: "Trade one token for another", icon: SwapIcon, group: "Trade", keywords: ["exchange", "convert", "trade"], href: "/swap" },
  { id: "perps", label: "Perps", short: "Perps", description: "Trade with leverage. You can lose all you put in.", icon: CandlesIcon, group: "Trade", keywords: ["leverage", "futures", "long", "short", "margin"], href: "/explore?room=trade&kind=perps" },
  { id: "predict", label: "Predictions", short: "Predict", description: "Buy shares in real-world outcomes", icon: TargetIcon, group: "Trade", keywords: ["markets", "odds", "outcomes", "bet"], href: "/explore?room=predict" },
  { id: "copy", label: "Copy a trader", short: "Copy", description: "Mirror another trader's moves", icon: CopyIcon, group: "Trade", keywords: ["follow", "social", "mirror"], href: "/explore?room=follow" },
  { id: "money", label: "Add to Money account", short: "Money", description: "Earn on stablecoins you are not using", icon: SavingsIcon, group: "Earn", keywords: ["earn", "yield", "interest", "save", "savings", "stablecoin"], href: "/money/add" },
  { id: "scan", label: "Scan QR", short: "Scan", description: "Pay, connect or add an address", icon: QrIcon, group: "Tools", keywords: ["qr", "camera", "connect", "pay"], href: "/scan" },
  { id: "batchSell", label: "Batch sell", short: "Batch", description: "Sell several small tokens at once", icon: LayersIcon, group: "Tools", keywords: ["dust", "small balances", "clean up", "sell"], href: "/batch-sell" },
  { id: "import", label: "Import token or NFT", short: "Import", description: "Add something that is not showing", icon: DownloadIcon, group: "Tools", keywords: ["add", "custom", "missing", "nft"], href: "/import" },
];

export const ACTION_GROUPS: Action["group"][] = ["Move tokens", "Trade", "Earn", "Tools"];

export const actionById = (id: ActionId) => ACTIONS.find((a) => a.id === id)!;

/** The 4 most used actions, highest first. Ties keep the order of ACTIONS. */
export function topByUsage(usage: UsageCounts, n = 4): ActionId[] {
  return ACTIONS.map((a) => a.id)
    .filter((id) => (usage[id] ?? 0) > 0)
    .sort((a, b) => (usage[b] ?? 0) - (usage[a] ?? 0))
    .slice(0, n);
}

/**
 * Default shortcut rows from SPEC.md. New and Holder get a fixed set.
 * Trader's comes from the usage counter in mock data (past sessions),
 * worked out once at session start, so shortcuts never move mid-session.
 */
export const DEFAULT_SHORTCUTS: Record<UserState, ActionId[]> = {
  new: ["buy", "swap", "send", "receive"],
  holder: ["buy", "swap", "send", "receive"],
  trader: topByUsage(MOCK.trader.usage),
};

/** What everyone gets with personalization off. */
export const PLAIN_SHORTCUTS: ActionId[] = DEFAULT_SHORTCUTS.new;
export const shortcutsFor = (state: UserState, personalize: boolean): ActionId[] => [...(personalize ? DEFAULT_SHORTCUTS[state] : PLAIN_SHORTCUTS)];
