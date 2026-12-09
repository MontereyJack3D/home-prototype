/** Time labels for History and Notifications. `now` is when the portfolio loaded, so labels never depend on render time. */

const MIN = 60_000;

export const atFrom = (now: number, minsAgo: number) => now - minsAgo * MIN;

const startOfDay = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** "Today", "Yesterday", or "Mon, Dec 7". */
export function dayLabel(t: number, now: number) {
  const days = Math.round((startOfDay(now) - startOfDay(t)) / (24 * 60 * MIN));
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return new Date(t).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** "Just now", "5 min ago", "3 h ago", "Yesterday", "4 days ago". */
export function ago(t: number, now: number) {
  const m = Math.max(0, Math.round((now - t) / MIN));
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  if (m < 24 * 60) return `${Math.floor(m / 60)} h ago`;
  const label = dayLabel(t, now);
  if (label === "Yesterday") return label;
  return `${Math.round(m / (24 * 60))} days ago`;
}

/** "2:14 PM". */
export const timeOf = (t: number) =>
  new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** Group items (already newest first) by day label, keeping order. */
export function groupByDay<T>(items: T[], at: (x: T) => number, now: number) {
  const groups: { label: string; items: T[] }[] = [];
  for (const item of items) {
    const label = dayLabel(at(item), now);
    const last = groups[groups.length - 1];
    if (last?.label === label) last.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}
