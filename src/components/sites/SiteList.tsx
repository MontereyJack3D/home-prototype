"use client";

import Link from "next/link";
import { siteById, type Site, type SiteAccess } from "@/data/explore";
import { accessName, useRemoveAccess } from "@/lib/sites";
import { useAppStore } from "@/lib/store";
import { AlertTriangleIcon } from "@/components/icons";

export function SiteMark({ site }: { site: Site }) {
  return (
    <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card bg-raised font-display text-sm font-semibold text-secondary">
      {site.name[0]}
    </span>
  );
}

/** Sites with any access: when each was last used, what it can still do, and one tap to take it back. */
export function SiteList({ sites, onRemoved }: { sites: SiteAccess[]; onRemoved: (msg: string) => void }) {
  const removeAccess = useRemoveAccess();
  const offline = useAppStore((s) => s.condition === "offline");
  return (
    <ul className="mt-2 divide-y divide-border rounded-card border border-border bg-surface">
      {sites.map((u) => {
        const s = siteById(u.siteId);
        const name = accessName(u);
        const text = (
          <>
            <span className="block text-sm font-medium break-words">
              {name} <span className="font-normal text-muted">· {u.lastUsed}</span>
            </span>
            <span className={`block text-xs ${u.risky ? "text-loss" : u.canSpend ? "text-warning" : "text-muted"}`}>{u.access}</span>
          </>
        );
        return (
          <li key={u.id} className="flex min-h-[64px] items-center gap-3 px-3 py-2">
            {s ? (
              <SiteMark site={s} />
            ) : (
              <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-card bg-loss/15 text-loss">
                <AlertTriangleIcon size={18} />
              </span>
            )}
            {s ? (
              <Link href={`/site?id=${s.id}`} className="flex min-h-[44px] min-w-0 flex-1 flex-col justify-center rounded-card focus-visible:outline-2 focus-visible:outline-accent">
                {text}
              </Link>
            ) : (
              <span className="min-w-0 flex-1">{text}</span>
            )}
            <button
              type="button"
              disabled={offline}
              onClick={() => onRemoved(removeAccess(u))}
              aria-label={u.canSpend ? `Stop ${name} spending your tokens` : `Disconnect ${name}`}
              className="min-h-[44px] shrink-0 px-2 text-sm font-medium text-accent disabled:text-muted focus-visible:outline-2 focus-visible:outline-accent"
            >
              {u.canSpend ? "Remove" : "Disconnect"}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
