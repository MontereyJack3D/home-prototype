/** Turning tokens or digital dollars into cash. Shared by Sell and Money's Move out. */
export type CashMethod = "bank" | "card";

export const CASH_METHODS: { id: CashMethod; label: string; short: string; hint: string; rate: number; takes: string }[] = [
  { id: "bank", label: "Bank account", short: "bank account", hint: "1 to 2 working days · 0.1% fee", rate: 0.001, takes: "1 to 2 working days" },
  { id: "card", label: "Debit card", short: "card", hint: "Within an hour · 1.5% fee", rate: 0.015, takes: "Within an hour" },
];

/** "Fri, Jan 2" for a bank (skipping weekends), "Today, by 3:40 PM" for a card. */
export function cashArrival(method: CashMethod, now: number) {
  const d = new Date(now);
  if (method === "card") {
    d.setMinutes(d.getMinutes() + 60);
    return `By ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  }
  for (let left = 2; left > 0; ) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) left--;
  }
  return `By ${d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}`;
}
