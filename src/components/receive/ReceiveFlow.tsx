"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { marketBySymbol, RECEIVE_NETWORKS, shortAddress } from "@/lib/market";
import { BottomSheet } from "@/components/BottomSheet";
import { BackHeader } from "@/components/ui/BackHeader";
import { CheckIcon, ChevronDownIcon, CopyIcon, QrIcon, ShareIcon } from "@/components/icons";

/** Networks that share one address. Shown once, with one QR code. */
type AddressGroup = { address: string; networks: { network: string; note: string }[] };

const letter = (network: string) => network.replace("Network ", "");

/** "Network A", "Networks A and B", "Networks A, B and C". */
function networkNames(group: AddressGroup): string {
  const names = group.networks.map((n) => letter(n.network));
  if (names.length === 1) return `Network ${names[0]}`;
  return `Networks ${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function groupByAddress(nets: typeof RECEIVE_NETWORKS): AddressGroup[] {
  const groups: AddressGroup[] = [];
  for (const { address, network, note } of nets) {
    const found = groups.find((g) => g.address === address);
    if (found) found.networks.push({ network, note });
    else groups.push({ address, networks: [{ network, note }] });
  }
  // The address that covers the most networks leads.
  return groups.sort((a, b) => b.networks.length - a.networks.length);
}

/**
 * Receive: one address and one QR code for every network that shares them, on screen right away.
 * Networks with a different address format sit below as their own rows.
 * From a token page (?token=eth) it covers only the networks that token is on.
 */
export function ReceiveFlow() {
  const symbol = useSearchParams().get("token");
  const m = symbol ? marketBySymbol(symbol) : undefined;
  const nets = m ? RECEIVE_NETWORKS.filter((n) => m.networks.includes(n.network)) : RECEIVE_NETWORKS;
  const [main, ...others] = groupByAddress(nets);
  const what = m ? m.ticker : "crypto";
  const [copied, setCopied] = useState<string | null>(null);
  const [qr, setQr] = useState<AddressGroup | null>(null);

  const copy = async (g: AddressGroup) => {
    try {
      await navigator.clipboard.writeText(g.address);
    } catch {
      // Clipboard can be blocked (an iframe, an old browser). Still confirm, it is a demo.
    }
    setCopied(g.address);
    setTimeout(() => setCopied((c) => (c === g.address ? null : c)), 2500);
  };
  const copiedGroup = [main, ...others].find((g) => g?.address === copied);

  return (
    <>
      <BackHeader title={m ? `Receive ${m.ticker}` : "Receive"} subtitle="Your address" center />
      <main className="flex flex-col gap-4 px-4 pb-8">
        {main && (
          <section aria-label="Your address" className="rounded-card border border-border bg-surface p-4">
            <Coverage group={main} />
            <AddressPanel group={main} what={what} copied={copied === main.address} onCopy={() => copy(main)} />
          </section>
        )}

        {others.length > 0 && (
          <section aria-labelledby="other-h">
            <h2 id="other-h" className="mb-2 text-sm font-medium text-secondary">
              Needs a different address
            </h2>
            <ul className="divide-y divide-border rounded-card border border-border bg-surface">
              {others.map((g) => {
                const done = copied === g.address;
                const name = networkNames(g);
                return (
                  <li key={g.address} className="flex items-center gap-3 py-2 pl-4 pr-2">
                    <NetworkBadge label={letter(g.networks[0].network)} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{name}</span>
                      <span className="block truncate font-mono text-sm text-muted">{shortAddress(g.address)}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => copy(g)}
                      aria-label={done ? `${name} address copied` : `Copy ${name} address`}
                      className={`flex h-[44px] w-[44px] items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-accent ${
                        done ? "text-gain" : "text-secondary hover:bg-raised hover:text-fg"
                      }`}
                    >
                      {done ? <CheckIcon size={20} strokeWidth={2.25} /> : <CopyIcon size={20} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setQr(g)}
                      aria-label={`Show ${name} QR code`}
                      className="flex h-[44px] w-[44px] items-center justify-center rounded-full text-secondary hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <QrIcon size={20} />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <p aria-live="polite" className="sr-only">
          {copiedGroup && `Address copied. Use it for ${what} sent on ${networkNames(copiedGroup)}.`}
        </p>

        <p className="text-sm text-muted">
          Check that the sender uses a network listed here. Funds sent on any other network may not arrive, and you may
          not be able to get them back.
        </p>
      </main>

      <BottomSheet open={!!qr} onClose={() => setQr(null)} title={qr ? `${networkNames(qr)} address` : ""} inPhoneFrame>
        {qr && <AddressPanel group={qr} what={what} copied={copied === qr.address} onCopy={() => copy(qr)} />}
      </BottomSheet>
    </>
  );
}

function NetworkBadge({ label, small = false }: { label: string; small?: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-full bg-raised font-display font-semibold text-secondary ${
        small ? "h-6 w-6 text-xs ring-2 ring-surface" : "h-10 w-10 text-sm"
      }`}
    >
      {label}
    </span>
  );
}

/** Which networks the address works on. One line by default; tap for the list. */
function Coverage({ group }: { group: AddressGroup }) {
  const [open, setOpen] = useState(false);
  const count = group.networks.length;
  if (count === 1)
    return <p className="mb-4 text-center text-sm text-secondary">Works on {networkNames(group)}</p>;
  return (
    <div className="mb-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="mx-auto flex min-h-[44px] items-center gap-2 rounded-pill border border-border px-4 text-sm font-medium hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span className="flex -space-x-1">
          {group.networks.slice(0, 3).map((n) => (
            <NetworkBadge key={n.network} label={letter(n.network)} small />
          ))}
        </span>
        One address for {count} networks
        <ChevronDownIcon size={16} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="mt-3 divide-y divide-border rounded-card bg-raised px-3">
          {group.networks.map((n) => (
            <li key={n.network} className="flex min-h-[44px] items-center justify-between gap-3 text-sm">
              <span className="font-medium">{n.network}</span>
              <span className="text-muted">{n.note}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function AddressPanel({
  group,
  what,
  copied,
  onCopy,
}: {
  group: AddressGroup;
  what: string;
  copied: boolean;
  onCopy: () => void;
}) {
  const [shareNote, setShareNote] = useState<string | null>(null);
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text: group.address });
        return;
      } catch {
        return; // cancelled
      }
    }
    setShareNote("Sharing is not available in this browser. Copy the address instead.");
  };
  // Groups of 4 so the address can be read aloud and checked.
  const groups = group.address.match(/.{1,4}/g) ?? [group.address];

  return (
    <div className="flex flex-col items-center gap-4 pb-2">
      <p className="text-center text-sm text-secondary">
        Send only {what} on {networkNames(group)} to this address.
      </p>
      <div className="rounded-card bg-white p-4">
        <FakeQr value={group.address} />
      </div>
      <p className="max-w-[280px] text-center font-mono text-sm leading-relaxed break-all">
        {groups.map((g, i) => (
          <span key={i} className={i % 2 ? "text-muted" : "text-fg"}>
            {g}
          </span>
        ))}
      </p>
      <div className="grid w-full grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onCopy}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-pill bg-accent font-semibold text-bg hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {copied ? <CheckIcon size={18} strokeWidth={2.25} /> : <CopyIcon size={18} />}
          {copied ? "Copied" : "Copy address"}
        </button>
        <button
          type="button"
          onClick={share}
          className="flex min-h-[48px] items-center justify-center gap-2 rounded-pill border border-border font-semibold hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
        >
          <ShareIcon size={18} />
          Share
        </button>
      </div>
      <p aria-live="polite" className={shareNote ? "text-sm text-muted" : "sr-only"}>
        {shareNote}
      </p>
      <p className="text-xs text-muted">Sample QR code for this prototype. It does not encode a real address.</p>
    </div>
  );
}

/** A QR-looking grid seeded by the address: finder squares in three corners, pattern elsewhere. */
function FakeQr({ value, size = 200 }: { value: string; size?: number }) {
  const N = 25;
  const cells = useMemo(() => {
    let h = 2166136261;
    for (const ch of value) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const next = () => {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      return (h >>> 0) % 100;
    };
    const finder = (r: number, c: number) => {
      for (const [r0, c0] of [
        [0, 0],
        [0, N - 7],
        [N - 7, 0],
      ]) {
        const y = r - r0;
        const x = c - c0;
        if (y >= -1 && y <= 7 && x >= -1 && x <= 7) {
          if (y < 0 || y > 6 || x < 0 || x > 6) return 0; // quiet ring
          return y === 0 || y === 6 || x === 0 || x === 6 || (y >= 2 && y <= 4 && x >= 2 && x <= 4) ? 1 : 0;
        }
      }
      return -1;
    };
    const out: [number, number][] = [];
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const f = finder(r, c);
        if (f === 1 || (f === -1 && next() < 48)) out.push([r, c]);
      }
    return out;
  }, [value]);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${N} ${N}`} role="img" aria-label="QR code for this address" shapeRendering="crispEdges">
      {cells.map(([r, c]) => (
        <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#000" />
      ))}
    </svg>
  );
}
