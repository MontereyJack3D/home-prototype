"use client";

import Link from "next/link";
import { useState } from "react";
import type { UserState } from "@/data/mock";
import { formatUsd } from "@/lib/format";
import { CopyingCard, CopySheet, Face, FollowButton, Stat } from "@/components/follow/parts";
import { CopyIcon } from "@/components/icons";
import { LIVE, TRADERS, type Trader } from "@/data/explore";
import { usePersona } from "@/lib/store";
import { marketBySymbol } from "@/lib/market";
import type { Done } from "./ExploreScreen";
import { card, ChangeText, Chips, Spark } from "./parts";

type View = "live" | "top" | "following";

/** Traders: what they did, how it went, and how badly it has gone before. */
export function FollowRoom({ userState, openId, onDone }: { userState: UserState; openId: string | null; onDone: Done }) {
  const [view, setView] = useState<View>(openId ? "top" : "live");
  const following = usePersona((p) => p.following);
  const copyingMap = usePersona((p) => p.copying);
  const sharing = usePersona((p) => !!p.sharing);
  const copied = TRADERS.filter((t) => copyingMap[t.id]);
  const [copying, setCopying] = useState<Trader | null>(null);
  const byId = (id: string) => TRADERS.find((t) => t.id === id)!;
  const list = view === "following" ? TRADERS.filter((t) => following.includes(t.id)) : openId ? [byId(openId) ?? TRADERS[0], ...TRADERS.filter((t) => t.id !== openId)] : TRADERS;

  return (
    <div className="flex flex-col gap-4">
      <Chips
        label="View"
        options={[
          { id: "live", label: "Live trades" },
          { id: "top", label: "Traders" },
          { id: "following", label: `Following${following.length ? ` ${following.length}` : ""}` },
        ]}
        value={view}
        onChange={setView}
      />

      {view === "live" && (
        <ul className="flex flex-col gap-2">
          {LIVE.filter((l) => l.listed !== false).map((l) => {
            const t = byId(l.traderId);
            const m = marketBySymbol(l.symbol)!;
            return (
              <li key={l.id} className={`p-4 ${card}`}>
                <div className="flex items-center gap-3">
                  <Face trader={t} />
                  <p className="min-w-0 flex-1 text-sm">
                    <Link href={`/trader?id=${t.id}`} className="font-medium hover:underline focus-visible:outline-2 focus-visible:outline-accent">
                      {t.name}
                    </Link>{" "}
                    <span className="text-secondary">{l.verb.toLowerCase()}</span>{" "}
                    <span className="font-medium">
                      {formatUsd(l.amountUsd).replace(".00", "")} of {m.ticker}
                    </span>
                    <span className="block text-xs text-muted">{l.ago} ago</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setCopying(t)}
                    className="min-h-[44px] rounded-pill bg-raised px-4 text-sm font-semibold hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    Copy
                  </button>
                </div>
                {l.note && <p className="mt-2 text-sm text-secondary">&ldquo;{l.note}&rdquo;</p>}
                <div className="mt-3 flex items-end justify-between gap-3">
                  <Spark market={m} width={230} height={44} mark />
                  <span className="text-right text-xs">
                    <span className="block text-muted">{m.ticker} today</span>
                    <ChangeText pct={m.changePct["1D"]} />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {view !== "live" && (
        <>
          {view === "following" && copied.map((t) => <CopyingCard key={t.id} trader={t} onEdit={() => setCopying(t)} onDone={onDone} />)}
          {view === "top" && <p className="text-xs text-muted">Steadiest first, not biggest gain first. Last 90 days.</p>}
          {list.length === 0 ? (
            <p className={`p-4 text-sm text-secondary ${card}`}>You don&apos;t follow anyone yet. Following is free and never trades for you.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {list.map((t) => {
                return (
                  <li key={t.id} className={`p-4 ${card}`}>
                    <div className="flex items-center gap-3">
                      <Face trader={t} />
                      <div className="min-w-0 flex-1">
                        <Link href={`/trader?id=${t.id}`} className="block rounded-card hover:underline focus-visible:outline-2 focus-visible:outline-accent">
                          <h3 className="font-medium">{t.name}</h3>
                          <p className="text-xs text-muted">
                            {t.focus} · {t.months} months
                          </p>
                        </Link>
                      </div>
                      <FollowButton trader={t} />
                    </div>
                    <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-sm">
                      <Stat k="Return" v={`+${t.returnPct}%`} cls="text-gain" />
                      <Stat k="Worst drop" v={`-${t.worstDropPct}%`} cls="text-loss" />
                      <Stat k="Copied by" v={t.copiers.toLocaleString("en-US")} />
                    </dl>
                    <button
                      type="button"
                      onClick={() => setCopying(t)}
                      className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-pill bg-raised text-sm font-semibold hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <CopyIcon size={16} />
                      Copy {t.name}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {userState === "trader" && (
        <Link href="/share" className="flex min-h-[64px] flex-col justify-center rounded-card border border-accent/40 bg-accent/10 px-4 py-3 text-left text-sm hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent">
          <span className="block font-medium">{sharing ? "You share your trades" : "Share your own trades"}</span>
          <span className="block text-secondary">{sharing ? "Change what people see, or stop." : "Earn 15% of the fees when someone copies you. Your balance stays private."}</span>
        </Link>
      )}

      <CopySheet key={copying?.id ?? "none"} trader={copying} onClose={() => setCopying(null)} onDone={onDone} />
    </div>
  );
}
