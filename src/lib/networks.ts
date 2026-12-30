/**
 * Sample networks. Each one charges its fee in its own token, which is why the
 * app sometimes has to take a fee from something else (see lib/fees.ts).
 */
export type NetworkInfo = { id: string; note: string; feeSymbol: string; feeTicker: string; feeUsd: number; takes: string };

export const NETWORKS: NetworkInfo[] = [
  { id: "Network A", note: "Main network. Higher fees.", feeSymbol: "eth", feeTicker: "ETH", feeUsd: 0.05, takes: "About 15 seconds" },
  { id: "Network B", note: "Low fees", feeSymbol: "eth", feeTicker: "ETH", feeUsd: 0.01, takes: "A few seconds" },
  { id: "Network C", note: "Low fees", feeSymbol: "eth", feeTicker: "ETH", feeUsd: 0.01, takes: "A few seconds" },
  { id: "Network S", note: "Different address format", feeSymbol: "sol", feeTicker: "SOL", feeUsd: 0.01, takes: "A few seconds" },
];

export const networkById = (id: string) => NETWORKS.find((n) => n.id === id) ?? NETWORKS[0];

/** Added for each move between networks. */
export const BRIDGE_FEE_USD = 0.12;

/** Holdings that are staked or lent sit outside the four networks: they count, but can't be spent. */
export const isLocked = (network: string) => !NETWORKS.some((n) => n.id === network);
export const STAKED = "Staked";
/** On its way back from staking. Counted, but can't be used yet. */
export const UNSTAKING = "Unstaking, ready in 2 days";
export const LENT = "Lent on Harbor Lend";
