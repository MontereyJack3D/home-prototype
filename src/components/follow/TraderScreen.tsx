"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { LIVE, liveWhat, type Trader } from "@/data/explore";
import { formatUsd, pnlColor } from "@/lib/format";
import { useAppStore, usePersona } from "@/lib/store";
import { blockedReason } from "@/lib/condition";
import { EmptyState, FlowPage, Gate, primaryCls } from "@/components/flow/kit";
import { card } from "@/components/explore/parts";
import { CopyingCard, CopySheet, Face, FollowButton, Stat, traderById } from "./parts";

/** One trader: the return and the worst drop side by side, what they trade, and how past trades went. */
export function TraderScreen() {
  const t = traderById(useSearchParams().get("id"));
  const [editing, setEditing] = useState(false);
  const [said, setSaid] = useState("");
  const copying = usePersona((p) => !!t && !!p.copying[t.id]);
  const blocked = useAppStore((s) => blockedReason(s.condition));
  return (
    <FlowPage
      title={t?.name ?? "Trader"}
      subtitle={t && `${t.focus} · ${t.months} months`}
      footer={
        t && !copying ? (
          <button type="button" disabled={!!blocked} onClick={() => setEditing(true)} className={primaryCls}>
            {blocked ?? `Copy ${t.name}`}
          </button>
        ) : undefined
      }
    >
      <Gate what="this trader">
        {() =>
          t ? (
            <>
              <p role="status" className={said ? "rounded-card border border-border bg-raised px-4 py-3 text-sm" : "sr-only"}>
                {said}
              </p>
              <Profile t={t} />
              {copying && <CopyingCard trader={t} onEdit={() => setEditing(true)} onDone={setSaid} />}
              <History t={t} />
              {editing && <CopySheet trader={t} onClose={() => setEditing(false)} onDone={setSaid} />}
            </>
          ) : (
            <EmptyState title="We can't find this trader" body="They may have stopped sharing their trades." action={{ label: "See traders", href: "/explore?room=follow" }} />
          )
        }
      </Gate>
    </FlowPage>
  );
}

function Profile({ t }: { t: Trader }) {
  return (
    <>
      <section aria-label="About" className="flex items-center gap-3">
        <Face trader={t} size={56} />
        <p className="min-w-0 flex-1 text-sm text-secondary">{t.about}</p>
        <FollowButton trader={t} />
      </section>
      <section aria-label="Last 90 days" className={`p-4 ${card}`}>
        <h2 className="text-sm font-medium text-secondary">Last 90 days</h2>
        <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
          <Stat k="Return" v={`+${t.returnPct}%`} cls="text-gain" />
          <Stat k="Worst drop" v={`-${t.worstDropPct}%`} cls="text-loss" />
          <Stat k="Copied by" v={t.copiers.toLocaleString("en-US")} />
        </dl>
        <p className="mt-3 text-sm text-secondary">
          $100 copied at the worst moment would have fallen to {formatUsd(100 - t.worstDropPct)}. Past results don&apos;t tell you what comes next.
        </p>
      </section>
    </>
  );
}

function History({ t }: { t: Trader }) {
  const live = LIVE.filter((l) => l.traderId === t.id);
  return (
    <>
      <section aria-labelledby="mix-h">
        <h2 id="mix-h" className="font-display text-lg font-semibold">
          What {t.name} trades
        </h2>
        <ul className="mt-2 space-y-3">
          {t.mix.map((m) => (
            <li key={m.label} className="text-sm">
              <span className="flex justify-between">
                <span>{m.label}</span>
                <span className="text-muted">{m.pct}%</span>
              </span>
              <span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-raised">
                <span className="block h-full rounded-full bg-accent" style={{ width: `${m.pct}%` }} />
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="past-h">
        <h2 id="past-h" className="font-display text-lg font-semibold">
          Trades
        </h2>
        <p className="text-sm text-muted">Every trade counts, wins and losses.</p>
        <ul className={`mt-2 divide-y divide-border px-4 text-sm ${card}`}>
          {live.map((l) => (
            <li key={l.id} className="flex min-h-[56px] items-center justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="block font-medium">
                  {l.verb} {liveWhat(l)}
                </span>
                <span className="block text-muted">{l.ago} ago</span>
              </span>
              <span className="shrink-0 text-muted">{l.verb === "Bought" ? "Still open" : "Part sold"}</span>
            </li>
          ))}
          {t.past.map((p) => (
            <li key={p.what + p.when} className="flex min-h-[56px] items-center justify-between gap-3 py-2">
              <span className="min-w-0">
                <span className="block font-medium">{p.what}</span>
                <span className="block text-muted">{p.when}</span>
              </span>
              <span className={`shrink-0 font-display ${pnlColor(p.resultPct)}`}>
                {p.resultPct > 0 ? "+" : ""}
                {p.resultPct}%
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">Made-up trader and sample results.</p>
      </section>
    </>
  );
}
