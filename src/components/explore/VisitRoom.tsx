"use client";

import { useState, type FormEvent } from "react";
import type { UserState } from "@/data/mock";
import { BottomSheet } from "@/components/BottomSheet";
import { AlertTriangleIcon, CheckIcon, ChevronRightIcon, GlobeIcon } from "@/components/icons";
import { JOBS, SITES, USED_SITES, type Job, type Site } from "@/data/explore";
import { card, Chips, primaryBtn } from "./parts";

/** The browser, labeled as one, plus the sites this person has used and what each can still do. */
export function VisitRoom({ userState, startJob, onDone }: { userState: UserState; startJob: Job | null; onDone: (msg: string) => void }) {
  const [address, setAddress] = useState("");
  const [job, setJob] = useState<Job | "all">(startJob ?? "all");
  const [removed, setRemoved] = useState<string[]>([]);
  const [opening, setOpening] = useState<Site | { unknown: string } | null>(null);
  const used = USED_SITES[userState].filter((u) => !removed.includes(u.siteId));
  const list = SITES.filter((s) => job === "all" || s.job === job);

  const go = (e: FormEvent) => {
    e.preventDefault();
    const q = address.trim().toLowerCase();
    if (!q) return;
    const known = SITES.find((s) => s.host === q.replace(/^https?:\/\//, "").replace(/\/.*$/, "") || s.name.toLowerCase() === q);
    setOpening(known ?? { unknown: address.trim() });
  };

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={go} aria-label="Browser">
        <label htmlFor="address" className="mb-2 block font-display text-base font-semibold">
          Browser
        </label>
        <div className="flex min-h-[48px] items-center gap-2 rounded-pill border border-border bg-raised pl-4 pr-1 focus-within:border-accent">
          <GlobeIcon size={18} className="shrink-0 text-muted" />
          <input
            id="address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Type a web address"
            autoComplete="off"
            autoCapitalize="none"
            enterKeyHint="go"
            className="min-w-0 flex-1 bg-transparent text-fg placeholder:text-muted focus:outline-none"
          />
          <button type="submit" className="min-h-[44px] rounded-pill px-4 text-sm font-semibold text-accent focus-visible:outline-2 focus-visible:outline-accent">
            Go
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">Your wallet comes with you, so there&apos;s nothing to scan or switch to.</p>
      </form>

      {!startJob && used.length > 0 && (
        <section aria-labelledby="used-h">
          <h2 id="used-h" className="font-display text-base font-semibold">
            Sites you&apos;ve used
          </h2>
          <ul className={`mt-2 divide-y divide-border ${card}`}>
            {used.map((u) => {
              const s = SITES.find((x) => x.id === u.siteId)!;
              return (
                <li key={u.siteId} className="flex min-h-[64px] items-center gap-3 px-3 py-2">
                  <SiteMark site={s} />
                  <button type="button" onClick={() => setOpening(s)} className="min-h-[44px] min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-accent">
                    <span className="block text-sm font-medium">
                      {s.name} <span className="font-normal text-muted">· {u.lastUsed}</span>
                    </span>
                    <span className={`block text-xs ${u.canSpend ? "text-warning" : "text-muted"}`}>{u.access}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRemoved((r) => [...r, u.siteId]);
                      onDone(u.canSpend ? `${s.name} can no longer spend your tokens.` : `${s.name} is disconnected.`);
                    }}
                    aria-label={u.canSpend ? `Stop ${s.name} spending your tokens` : `Disconnect ${s.name}`}
                    className="min-h-[44px] shrink-0 px-2 text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    {u.canSpend ? "Remove" : "Disconnect"}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section aria-labelledby="sites-h" className="flex flex-col gap-2">
        <h2 id="sites-h" className="font-display text-base font-semibold">
          Find a site by what you want to do
        </h2>
        <Chips label="Job" options={[{ id: "all" as const, label: "All" }, ...JOBS]} value={job} onChange={setJob} />
        <ul className={`divide-y divide-border overflow-hidden ${card}`}>
          {list.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setOpening(s)}
                className="flex min-h-[64px] w-full items-center gap-3 px-3 py-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
              >
                <SiteMark site={s} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{s.name}</span>
                  <span className="block text-xs text-muted">{s.what}</span>
                </span>
                <ChevronRightIcon size={16} className="text-muted" />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <BottomSheet
        open={!!opening}
        onClose={() => setOpening(null)}
        title={opening ? ("unknown" in opening ? "We don't know this site" : `Connect to ${opening.name}?`) : "Site"}
        inPhoneFrame
      >
        {opening && ("unknown" in opening ? (
          <div className="space-y-4">
            <p className="flex gap-3 rounded-card border border-warning/40 bg-warning/10 p-3 text-sm">
              <AlertTriangleIcon size={18} className="mt-0.5 shrink-0 text-warning" />
              <span className="min-w-0 break-words">Check the spelling of <strong>{opening.unknown}</strong>. Copycat sites often change one letter.</span>
            </p>
            <button type="button" className={primaryBtn} onClick={() => setOpening(null)}>
              Go back
            </button>
            <button
              type="button"
              onClick={() => {
                setOpening(null);
                onDone("Opening sites isn't part of this prototype.");
              }}
              className="min-h-[44px] w-full text-sm font-medium text-secondary focus-visible:outline-2 focus-visible:outline-accent"
            >
              Open without connecting my wallet
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-muted">{opening.host}</p>
            <ul className="space-y-3 rounded-card border border-border bg-raised p-4 text-sm">
              <li className="flex gap-3">
                <CheckIcon size={18} strokeWidth={2.25} className="shrink-0 text-gain" />
                It can see your address and what you hold
              </li>
              <li className="flex gap-3">
                <AlertTriangleIcon size={18} className="shrink-0 text-warning" />
                It can&apos;t move anything unless you approve it
              </li>
            </ul>
            <button
              type="button"
              className={primaryBtn}
              onClick={() => {
                setOpening(null);
                onDone("Opening sites isn't part of this prototype.");
              }}
            >
              Connect
            </button>
          </div>
        ))}
      </BottomSheet>
    </div>
  );
}

export function SiteMark({ site }: { site: Site }) {
  return (
    <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card bg-raised font-display text-sm font-semibold text-secondary">
      {site.name[0]}
    </span>
  );
}
