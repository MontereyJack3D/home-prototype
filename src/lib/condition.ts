/**
 * Demo only: what is going wrong. Every screen that shows balances reads this,
 * so each problem is explained the same way everywhere.
 *
 * Rules: never show $0 for "we don't know", say the assets are safe when they are,
 * say how old a number is, and pause only what is affected.
 */

export type Condition = "normal" | "loading" | "network" | "stale" | "offline" | "error";

export const CONDITIONS: { id: Condition; label: string; hint: string }[] = [
  { id: "normal", label: "Normal", hint: "Everything is working" },
  { id: "loading", label: "Loading", hint: "Shapes, never $0" },
  { id: "network", label: "A network is down", hint: "Only that network is paused" },
  { id: "stale", label: "Prices delayed", hint: "Old prices say how old they are" },
  { id: "offline", label: "Offline", hint: "Last known balance, sending paused" },
  { id: "error", label: "Can't load", hint: "Explains, then offers a retry" },
];

export const isCondition = (s: string | null): s is Condition => CONDITIONS.some((c) => c.id === s);

/** Actions that still work with no connection. */
export const WORKS_OFFLINE = ["receive"];

export const DOWN_NETWORK = "Network B";

/** One line per problem, plus the age shown under the balance. */
export const CONDITION_COPY: Partial<Record<Condition, { message: string; age: string; retry?: boolean }>> = {
  network: {
    message: `${DOWN_NETWORK} isn't responding. Your assets are safe. Sends and swaps there are paused, and everything else works.`,
    age: `${DOWN_NETWORK} last checked 4 min ago`,
  },
  stale: {
    message: "Prices are 12 min old. You'll see a fresh price before you confirm anything.",
    age: "Prices from 12 min ago",
    retry: true,
  },
  offline: {
    message: "You're offline. This is your last known balance. Sending is paused, but you can still show your address.",
    age: "Last updated 26 min ago",
    retry: true,
  },
};

/** Why something that spends can't run right now, or null when it can. */
export function blockedReason(condition: Condition, networks: string[] = []): string | null {
  if (condition === "offline") return "You're offline. Connect to continue";
  if (condition === "network" && networks.includes(DOWN_NETWORK)) return `${DOWN_NETWORK} isn't responding`;
  return null;
}
