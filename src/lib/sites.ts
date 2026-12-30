"use client";

import { siteById, type Site, type SiteAccess } from "@/data/explore";
import { useSpendable } from "@/lib/balanceService";
import { planFee, spendEffects } from "@/lib/fees";
import { useAppStore } from "@/lib/store";

/**
 * What each site can do. One list in the store, read by Explore's Visit room,
 * Activity's Sites view, Security and the Extension bar, so they always agree.
 */

export const REVOKE_FEE_USD = 0.01;

export const accessName = (a: SiteAccess) => siteById(a.siteId)?.name ?? a.spender ?? "A site";

/** One tap. Disconnecting is free; taking back spending costs a network fee. Both are logged. Returns what happened. */
export function useRemoveAccess() {
  const patch = useAppStore((s) => s.patch);
  const record = useAppStore((s) => s.record);
  const offline = useAppStore((s) => s.condition === "offline");
  const spend = useSpendable();
  return (a: SiteAccess): string => {
    const name = accessName(a);
    if (offline) return "You're offline. Connect to change what sites can do.";
    const fee = a.canSpend ? planFee(spend?.tokens ?? [], "Network B", REVOKE_FEE_USD, null) : null;
    const pay = fee?.pay;
    patch((p) => ({ sites: p.sites.filter((x) => x.id !== a.id) }));
    record({
      effects: pay && spend ? spendEffects(spend.tokens, pay.symbol, 0, fee, "Network B") : [],
      tx: {
        kind: "site",
        title: a.canSpend ? `Removed access for ${name}` : `Disconnected ${name}`,
        detail: a.canSpend ? `It can't spend your ${a.token} anymore` : "It can't see your address anymore",
        amountUsd: 0,
        direction: "move",
        feeUsd: pay ? REVOKE_FEE_USD : 0,
        networks: a.canSpend ? ["Network B"] : [],
        siteId: a.siteId ?? undefined,
        who: name,
        why: a.canSpend ? `It could spend your ${a.token} without asking. Now it can't. ${pay ? fee!.why : "We covered the network fee."}` : "Disconnecting is free, because nothing changes on a network.",
        next: { label: "See all sites", href: "/history?view=sites" },
      },
    });
    return a.canSpend ? `${name} can no longer spend your ${a.token}.` : `${name} is disconnected.`;
  };
}

/** Let a site see your address. */
export function useConnectSite() {
  const patch = useAppStore((s) => s.patch);
  const record = useAppStore((s) => s.record);
  return (site: Site) => {
    patch((p) => ({
      sites: p.sites.some((x) => x.siteId === site.id)
        ? p.sites.map((x) => (x.siteId === site.id ? { ...x, lastUsed: "Just now" } : x))
        : [{ id: `a-${site.id}`, siteId: site.id, lastUsed: "Just now", access: "Can see your address", accountId: p.accountId }, ...p.sites],
    }));
    record({
      effects: [],
      tx: { kind: "site", title: `Connected to ${site.name}`, detail: "It can see your address", amountUsd: 0, direction: "move", feeUsd: 0, siteId: site.id, who: site.name, why: "It can see your address and what you hold. It can't move anything unless you approve it.", next: { label: "See all sites", href: "/history?view=sites" } },
    });
  };
}
