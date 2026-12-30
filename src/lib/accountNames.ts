/** Account names: no two the same, so nobody sends to the wrong one. */
export const MAX_NAME = 24;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** "Savings" is taken, so "Savings 2". */
export function freeName(want: string, taken: string[]): string {
  const base = want.trim().replace(/\s+\d+$/, "") || "Account";
  for (let n = 2; ; n++) {
    const name = `${base} ${n}`;
    if (!taken.some((t) => same(t, name))) return name;
  }
}

/** The next plain "Account 4". */
export function nextAccountName(taken: string[]): string {
  for (let n = taken.length + 1; ; n++) if (!taken.some((t) => same(t, `Account ${n}`))) return `Account ${n}`;
}

/** What is wrong with a name, and a free one to use instead. */
export function checkName(name: string, taken: string[]): { text: string; suggest: string } | null {
  if (!name.trim()) return { text: "Give it a name.", suggest: nextAccountName(taken) };
  if (taken.some((t) => same(t, name))) return { text: `You already have an account called ${name.trim()}.`, suggest: freeName(name, taken) };
  return null;
}

/** A made-up address for an account created in this demo. */
export const sampleAddress = () => `0x${Array.from(crypto.getRandomValues(new Uint8Array(20)), (b) => b.toString(16).padStart(2, "0")).join("")}`;
