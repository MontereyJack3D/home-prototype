"use client";

import { useState } from "react";
import type { Portfolio } from "@/lib/balanceService";
import { formatSignedUsd } from "@/lib/format";
import { useAppStore, usePersona, type Sharing } from "@/lib/store";
import { CheckIcon, CloseIcon } from "@/components/icons";
import { FlowPage, Gate, MainButton, secondaryCls } from "@/components/flow/kit";
import { card } from "@/components/explore/parts";
import { SwitchRow } from "@/components/ui/Switch";

/** Exactly what becomes public, shown before anything does. */
export function ShareSetup() {
  return (
    <FlowPage title="Share your trades">
      <Gate what="your trades">{(data) => <Setup data={data} />}</Gate>
    </FlowPage>
  );
}

function Setup({ data }: { data: Portfolio }) {
  const saved = usePersona((p) => p.sharing);
  const patch = useAppStore((s) => s.patch);
  const [s, setS] = useState<Sharing>(saved ?? { trades: true, returns: true, sizes: false });
  const [said, setSaid] = useState("");
  const set = (c: Partial<Sharing>) => {
    setS({ ...s, ...c });
    setSaid("");
  };
  const same = !!saved && saved.returns === s.returns && saved.sizes === s.sizes;
  const latest = data.perps?.positions[0];
  const example = latest ? `Opened ${latest.asset} ${latest.side.toLowerCase()} at ${latest.leverage}x` : data.transactions[0]?.title ?? "Bought ETH";
  const never = ["Your balance", "Your name, email or address", "Tokens you hold but don't trade", "Your Money account and card"];

  return (
    <>
      <p className="text-sm text-secondary">Other people can follow you and copy your trades. You earn 15% of the fee each time someone copies one. You can stop at any time.</p>
      {saved && (
        <p className="flex items-center gap-2 rounded-card border border-gain/30 bg-gain/10 px-4 py-3 text-sm">
          <CheckIcon size={16} strokeWidth={2.25} className="shrink-0 text-gain" />
          You&apos;re sharing your trades as Trader 4812.
        </p>
      )}
      <section aria-labelledby="pub-h">
        <h2 id="pub-h" className="font-display text-lg font-semibold">
          What people see
        </h2>
        <div className={`mt-2 divide-y divide-border ${card}`}>
          <p className="flex min-h-[60px] items-center gap-3 px-4 py-2">
            <span className="flex-1">
              <span className="block font-medium">What you trade, and when</span>
              <span className="block text-sm text-muted">New trades only. Nothing from before today</span>
            </span>
            <span className="text-sm text-muted">Always on</span>
          </p>
          <SwitchRow label="How each trade went" hint="As a percent, wins and losses both" on={s.returns} onChange={(returns) => set({ returns })} />
          <SwitchRow label="How big each trade was" hint="In dollars. Off keeps your size private" on={s.sizes} onChange={(sizes) => set({ sizes })} />
        </div>
      </section>
      <section aria-labelledby="prev-h">
        <h2 id="prev-h" className="font-display text-lg font-semibold">
          How a trade looks to others
        </h2>
        <div aria-live="polite" className={`mt-2 p-4 text-sm ${card}`}>
          <p className="font-medium">Trader 4812</p>
          <p className="mt-1">{example}</p>
          <p className="mt-1 text-muted">
            {[s.returns ? `Result so far ${latest ? `${((latest.pnlUsd / latest.marginUsd) * 100).toFixed(1)}%` : "0.0%"}` : "Result hidden", s.sizes ? `Size ${latest ? formatSignedUsd(latest.sizeUsd).slice(1) : "$50.00"}` : "Size hidden"].join(" · ")}
          </p>
        </div>
      </section>
      <section aria-labelledby="never-h">
        <h2 id="never-h" className="font-display text-lg font-semibold">
          Never shown
        </h2>
        <ul className="mt-2 space-y-2 text-sm text-secondary">
          {never.map((n) => (
            <li key={n} className="flex items-center gap-2">
              <CloseIcon size={14} className="shrink-0 text-muted" />
              {n}
            </li>
          ))}
        </ul>
      </section>
      <p role="status" className={said ? "text-center text-sm text-secondary" : "sr-only"}>
        {said}
      </p>
      {!same && (
        <MainButton
          onClick={() => {
            patch({ sharing: { ...s, trades: true } });
            setSaid(saved ? "Saved." : "Your next trade will be public. Trades from before today stay private.");
          }}
        >
          {saved ? "Save changes" : "Start sharing"}
        </MainButton>
      )}
      {saved && (
        <button
          type="button"
          className={secondaryCls}
          onClick={() => {
            patch({ sharing: null });
            setSaid("Stopped. Nobody can see or copy your trades now.");
          }}
        >
          Stop sharing
        </button>
      )}
    </>
  );
}
