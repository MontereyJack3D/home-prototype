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
  group: "Move money" | "Trade" | "Earn" | "Tools";
};

/** The single action system. The + menu and the shortcut row both read from here. */
export const ACTIONS: Action[] = [
  { id: "buy", label: "Buy", short: "Buy", description: "Card, bank or Apple Pay", icon: PlusIcon, group: "Move money" },
  { id: "sell", label: "Sell", short: "Sell", description: "Cash out to bank or card, any token, any network", icon: CashIcon, group: "Move money" },
  { id: "send", label: "Send", short: "Send", description: "To an address, contact or username", icon: SendIcon, group: "Move money" },
  { id: "receive", label: "Receive", short: "Receive", description: "Show your address or QR code", icon: ReceiveIcon, group: "Move money" },
  { id: "bridge", label: "Bridge", short: "Bridge", description: "Move tokens to another network", icon: BridgeIcon, group: "Move money" },
  { id: "swap", label: "Swap", short: "Swap", description: "Trade one token for another", icon: SwapIcon, group: "Trade" },
  { id: "perps", label: "Perps", short: "Perps", description: "Trade with leverage. You can lose more than you expect.", icon: CandlesIcon, group: "Trade" },
  { id: "predict", label: "Predictions", short: "Predict", description: "Buy shares in real-world outcomes", icon: TargetIcon, group: "Trade" },
  { id: "copy", label: "Copy a trader", short: "Copy", description: "Mirror another trader's moves", icon: CopyIcon, group: "Trade" },
  { id: "money", label: "Add to Money account", short: "Money", description: "Earn on stablecoins you are not using", icon: SavingsIcon, group: "Earn" },
  { id: "scan", label: "Scan QR", short: "Scan", description: "Pay, connect or add an address", icon: QrIcon, group: "Tools" },
  { id: "batchSell", label: "Batch sell", short: "Batch", description: "Sell several small tokens at once", icon: LayersIcon, group: "Tools" },
  { id: "import", label: "Import token or NFT", short: "Import", description: "Add something that is not showing", icon: DownloadIcon, group: "Tools" },
];

export const ACTION_GROUPS: Action["group"][] = ["Move money", "Trade", "Earn", "Tools"];

export const actionById = (id: ActionId) => ACTIONS.find((a) => a.id === id)!;

export const DEFAULT_SHORTCUTS: Record<"new" | "holder" | "trader", ActionId[]> = {
  new: ["buy", "swap", "send", "receive"],
  holder: ["buy", "swap", "send", "receive"],
  trader: ["perps", "predict", "swap", "send"],
};
