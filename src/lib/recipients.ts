import type { Contact } from "@/data/accounts";

/**
 * Who a send is going to, and whether to worry. The check that matters most is
 * the look-alike: scammers make an address whose first and last characters
 * match one you have used, hoping you copy it from your history.
 */
export type Known = { id: string; name: string; address: string; kind: "own" | "contact" | "recent"; accountId?: string };

export type Recipient =
  | { ok: true; address: string; name: string | null; known: Known | null; accountId?: string; first: boolean; lookalike: Known | null }
  | { ok: false; why: string };

const HEX = /^0x[0-9a-fA-F]*$/;
const ends = (a: string) => `${a.slice(0, 6)}${a.slice(-4)}`.toLowerCase();

export function knownPeople(contacts: Contact[], recents: string[], own: { id: string; name: string; address: string }[]): Known[] {
  const named: Known[] = [
    ...own.map((a) => ({ id: `own-${a.id}`, name: a.name, address: a.address, kind: "own" as const, accountId: a.id })),
    ...contacts.map((c) => ({ ...c, kind: "contact" as const })),
  ];
  return [...named, ...recents.filter((r) => !named.some((n) => n.address === r)).map((r) => ({ id: r, name: "", address: r, kind: "recent" as const }))];
}

export function checkRecipient(raw: string, known: Known[]): Recipient {
  const q = raw.trim();
  if (!q) return { ok: false, why: "Choose who gets it." };
  const byName = known.find((k) => k.name && k.name.toLowerCase() === q.replace(/^@/, "").toLowerCase());
  if (byName) return { ok: true, address: byName.address, name: byName.name, known: byName, accountId: byName.accountId, first: false, lookalike: null };
  if (!/^0x/i.test(q)) return { ok: false, why: `Nobody in your contacts is called "${q.slice(0, 20)}". Paste their address instead.` };
  if (!HEX.test(q)) return { ok: false, why: "That address has a character that doesn't belong. Copy it again." };
  if (q.length !== 42) return { ok: false, why: `That address is ${q.length < 42 ? "too short" : "too long"}. It has ${q.length} characters and needs 42.` };
  const same = known.find((k) => k.address.toLowerCase() === q.toLowerCase());
  if (same) return { ok: true, address: same.address, name: same.name || null, known: same, accountId: same.accountId, first: false, lookalike: null };
  return { ok: true, address: q, name: null, known: null, first: true, lookalike: known.find((k) => ends(k.address) === ends(q)) ?? null };
}
