"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { marketBySymbol, RECEIVE_NETWORKS, shortAddress, EVM_ADDRESS } from "@/lib/market";
import { BottomSheet } from "@/components/BottomSheet";
import { BackHeader } from "@/components/ui/BackHeader";
import { CheckIcon, CopyIcon, InfoIcon, QrIcon, ShareIcon } from "@/components/icons";

type Net = (typeof RECEIVE_NETWORKS)[number];

/**
 * Receive: one row per network with the address, Copy and QR.
 * From a token page (?token=eth) it lists only the networks that token is on
 * and names the token in the warnings.
 */
export function ReceiveFlow() {
  const symbol = useSearchParams().get("token");
  const m = symbol ? marketBySymbol(symbol) : undefined;
  const nets = m ? RECEIVE_NETWORKS.filter((n) => m.networks.includes(n.network)) : RECEIVE_NETWORKS;
  const what = m ? m.ticker : "crypto";
  const [copied, setCopied] = useState<string | null>(null);
  const [qr, setQr] = useState<Net | null>(null);

  const copy = async (n: Net) => {
    try {
      await navigator.clipboard.writeText(n.address);
    } catch {
      // Clipboard can be blocked (an iframe, an old browser). Still confirm, it is a demo.
    }
    setCopied(n.network);
    setTimeout(() => setCopied((c) => (c === n.network ? null : c)), 2500);
  };

  const shared = nets.filter((n) => n.address === EVM_ADDRESS).length;

  return (
    <>
      <BackHeader title={m ? `Receive ${m.ticker}` : "Receive"} subtitle="Your address" center />
      <main className="flex flex-col gap-4 px-4 pb-8">
        <p className="flex gap-3 rounded-card border border-border bg-surface p-3 text-sm text-secondary">
          <InfoIcon size={18} className="mt-1 shrink-0 text-muted" />
          <span>
            Ask the sender which network they are sending {what} on, then share the address for that network.
            {shared > 1 && ` Networks ${nets.filter((n) => n.address === EVM_ADDRESS).map((n) => n.network.replace("Network ", "")).join(", ")} share one address.`}
          </span>
        </p>

        <ul className="divide-y divide-border rounded-card border border-border bg-surface">
          {nets.map((n) => {
            const done = copied === n.network;
            return (
              <li key={n.network} className="flex items-center gap-3 py-2 pl-4 pr-2">
                <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised font-display text-sm font-semibold text-secondary">
                  {n.network.replace("Network ", "")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{n.network}</span>
                  <span className="block truncate font-mono text-sm text-muted">{shortAddress(n.address)}</span>
                  <span className="block text-xs text-muted">{n.note}</span>
                </span>
                <button
                  type="button"
                  onClick={() => copy(n)}
                  aria-label={done ? `${n.network} address copied` : `Copy ${n.network} address`}
                  className={`flex h-[44px] w-[44px] items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-accent ${
                    done ? "text-gain" : "text-secondary hover:bg-raised hover:text-fg"
                  }`}
                >
                  {done ? <CheckIcon size={20} strokeWidth={2.25} /> : <CopyIcon size={20} />}
                </button>
                <button
                  type="button"
                  onClick={() => setQr(n)}
                  aria-label={`Show ${n.network} QR code`}
                  className="flex h-[44px] w-[44px] items-center justify-center rounded-full text-secondary hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <QrIcon size={20} />
                </button>
              </li>
            );
          })}
        </ul>

        <p aria-live="polite" className={copied ? "rounded-card border border-gain/30 bg-gain/10 px-3 py-2 text-sm" : "sr-only"}>
          {copied && `${copied} address copied. Only use it for ${what} sent on ${copied}.`}
        </p>

        <p className="text-sm text-muted">
          Funds sent on a network that is not listed here may not arrive, and you may not be able to get them back.
        </p>
      </main>

      <BottomSheet open={!!qr} onClose={() => setQr(null)} title={qr ? `${qr.network} address` : ""} inPhoneFrame>
        {qr && <QrPanel net={qr} what={what} copied={copied === qr.network} onCopy={() => copy(qr)} />}
      </BottomSheet>
    </>
  );
}

function QrPanel({ net, what, copied, onCopy }: { net: Net; what: string; copied: boolean; onCopy: () => void }) {
  const [shareNote, setShareNote] = useState<string | null>(null);
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text: net.address });
        return;
      } catch {
        return; // cancelled
      }
    }
    setShareNote("Sharing is not available in this browser. Copy the address instead.");
  };
  // Groups of 4 so the address can be read aloud and checked.
  const groups = net.address.match(/.{1,4}/g) ?? [net.address];

  return (
    <div className="flex flex-col items-center gap-4 pb-2">
      <p className="text-center text-sm text-secondary">
        Send only {what} on {net.network} to this address.
      </p>
      <div className="rounded-card bg-white p-4">
        <FakeQr value={net.address} />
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
