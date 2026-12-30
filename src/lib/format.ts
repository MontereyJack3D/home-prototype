const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatUsd = (n: number) => usd.format(n);

const sign = (n: number) => (n > 0 ? "+" : n < 0 ? "-" : "");

/** "+$5.10" / "-$1.20" */
export const formatSignedUsd = (n: number) => `${sign(n)}${usd.format(Math.abs(n))}`;

/** "-$0.10 (-0.07%) today" */
export function formatChange(changeUsd: number, changePct: number) {
  const s = sign(changeUsd);
  return `${s}${usd.format(Math.abs(changeUsd))} (${s}${Math.abs(changePct).toFixed(2)}%) today`;
}

/** Text color class for a gain, loss or flat number. */
export const pnlColor = (n: number) => (n > 0 ? "text-gain" : n < 0 ? "text-loss" : "text-muted");

/** Asset prices: "$46,900" for whole numbers, "$1,438.35" otherwise. */
export function formatPrice(n: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
}

/** "$50" for whole dollars, "$12.50" otherwise. */
export const shortUsd = (n: number) => usd.format(n).replace(/\.00$/, "");

/** Sample exchange rates, for the second currency in Settings. */
const RATES = { EUR: 0.92, GBP: 0.79 };
export const inCurrency = (n: number, currency: keyof typeof RATES) => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n * RATES[currency]);

/** Small fees read better in cents: "1¢", "12¢", "$1.05". */
export const smallUsd = (n: number) => (n > 0 && n < 1 ? `${Math.max(1, Math.round(n * 100))}¢` : usd.format(n));
