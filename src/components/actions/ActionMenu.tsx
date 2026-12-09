"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, CloseIcon, SearchIcon } from "@/components/icons";
import { ACTIONS, ACTION_GROUPS, actionById, type Action, type ActionId } from "@/lib/actions";
import { useAppStore } from "@/lib/store";

export type ActionMenuProps = {
  /** In the + sheet, tapping an action closes the sheet. On the full page it goes Home. */
  inSheet?: boolean;
};

function matches(a: Action, q: string) {
  if (!q) return true;
  const hay = [a.label, a.short, a.description, a.group, ...(a.keywords ?? [])].join(" ").toLowerCase();
  // Every word typed must appear somewhere: "cash bank" finds Sell.
  return q.split(/\s+/).every((w) => hay.includes(w));
}

/**
 * The full action menu: one action system, grouped as in SPEC.md, searchable.
 * Each row says "Shortcut" if it is in the row, otherwise offers "Pin".
 */
export function ActionMenu({ inSheet = false }: ActionMenuProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const shortcuts = useAppStore((s) => s.pinnedShortcuts[s.userState]);
  const pinShortcut = useAppStore((s) => s.pinShortcut);
  const recordUse = useAppStore((s) => s.recordUse);

  const q = query.trim().toLowerCase();
  const results = ACTIONS.filter((a) => matches(a, q));

  const pin = (id: ActionId) => {
    const r = pinShortcut(id);
    // The Pin button turns into a "Shortcut" label; keep focus on that row instead of losing it.
    requestAnimationFrame(() => document.getElementById(`action-${id}`)?.focus());
    const label = actionById(id).label;
    if (r.status === "added") setNotice(`${label} added to your shortcuts.`);
    if (r.status === "replaced")
      setNotice(`${label} is now a shortcut. It replaced ${actionById(r.replaced).label}, the one you use least.`);
  };

  const run = (id: ActionId) => {
    recordUse(id);
    const href = actionById(id).href;
    // Buy and Receive have screens. The rest are not part of this prototype: leave the menu like a real tap would.
    if (href && inSheet) router.replace(href);
    else if (href) router.push(href);
    else if (inSheet) router.back();
    else router.push("/home");
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="sticky top-0 z-10 -mx-4 bg-surface px-4 pb-1">
        <label className="flex min-h-[44px] items-center gap-2 rounded-card border border-border bg-raised px-3 focus-within:border-accent">
          <SearchIcon size={18} className="shrink-0 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search actions"
            aria-controls="action-results"
            placeholder="Search actions"
            autoComplete="off"
            enterKeyHint="search"
            className="w-full bg-transparent text-fg placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="-mr-2 flex h-[44px] w-[44px] shrink-0 items-center justify-center text-muted hover:text-fg"
            >
              <CloseIcon size={16} />
            </button>
          )}
        </label>
      </div>

      <p
        aria-live="polite"
        className={
          notice
            ? "flex items-start gap-2 rounded-card border border-gain/30 bg-gain/10 px-3 py-2 text-sm text-fg"
            : "sr-only"
        }
      >
        {notice && <CheckIcon size={16} strokeWidth={2.25} className="mt-1 shrink-0 text-gain" />}
        {notice}
      </p>

      <div id="action-results" className="flex flex-col gap-4">
        {ACTION_GROUPS.map((group) => {
          const items = results.filter((a) => a.group === group);
          if (items.length === 0) return null;
          return (
            <section key={group} aria-labelledby={`grp-${group}`}>
              <h3
                id={`grp-${group}`}
                className="mb-1 px-1 text-xs font-medium uppercase tracking-wider text-muted"
              >
                {group}
              </h3>
              <ul>
                {items.map((a) => {
                  const Icon = a.icon;
                  const inRow = shortcuts.includes(a.id);
                  return (
                    <li key={a.id} className="flex min-h-[56px] items-center gap-1">
                      <button
                        id={`action-${a.id}`}
                        type="button"
                        onClick={() => run(a.id)}
                        className="flex min-h-[56px] flex-1 items-center gap-3 rounded-card px-1 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised">
                          <Icon size={18} />
                        </span>
                        <span className="flex-1">
                          <span className="block font-medium">{a.label}</span>
                          <span className="block text-sm text-muted">{a.description}</span>
                        </span>
                      </button>
                      {inRow ? (
                        <span className="flex min-h-[44px] w-14 shrink-0 items-center justify-center text-xs text-muted">
                          Shortcut
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => pin(a.id)}
                          aria-label={`Pin ${a.label} to shortcuts`}
                          className="min-h-[44px] w-14 shrink-0 rounded-pill text-xs font-semibold text-accent hover:bg-accent/10 focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          Pin
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {results.length === 0 && (
          <p className="py-8 text-center text-sm text-muted">
            No actions match &ldquo;{query.trim()}&rdquo;. Try &ldquo;send&rdquo;, &ldquo;cash
            out&rdquo; or &ldquo;earn&rdquo;.
          </p>
        )}
      </div>
    </div>
  );
}
