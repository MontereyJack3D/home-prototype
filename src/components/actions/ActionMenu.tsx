"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ActionList } from "@/components/actions/ActionList";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { ACTIONS, actionById, MOBILE_ONLY, type Action, type ActionId } from "@/lib/actions";
import { useAppStore } from "@/lib/store";

export type ActionMenuProps = {
  /** In the + sheet, an action replaces the sheet, so Back returns to where you were. */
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
  const recordUse = useAppStore((s) => s.recordUse);

  const q = query.trim().toLowerCase();
  const extension = useAppStore((s) => s.device === "extension");
  const results = ACTIONS.filter((a) => matches(a, q) && !(extension && MOBILE_ONLY.includes(a.id)));

  const run = (id: ActionId) => {
    recordUse(id);
    const href = actionById(id).href;
    if (inSheet) router.replace(href);
    else router.push(href);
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

      <div id="action-results" className="flex flex-col gap-4">
        <ActionList actions={results} onRun={run} />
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
