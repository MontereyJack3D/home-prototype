"use client";

import { useState } from "react";
import { SearchIcon } from "@/components/icons";
import { ACTIONS, ACTION_GROUPS } from "@/lib/actions";
import { useAppStore } from "@/lib/store";

/** The full action menu. Used by /actions as a page and as a bottom sheet. */
export function ActionMenu() {
  const [query, setQuery] = useState("");
  const shortcuts = useAppStore((s) => s.pinnedShortcuts[s.userState]);
  const pinShortcut = useAppStore((s) => s.pinShortcut);

  const q = query.trim().toLowerCase();
  const matches = ACTIONS.filter(
    (a) => !q || a.label.toLowerCase().includes(q) || a.description.toLowerCase().includes(q),
  );

  return (
    <div className="flex flex-col gap-4">
      <label className="flex min-h-[44px] items-center gap-2 rounded-card border border-border bg-raised px-3">
        <SearchIcon size={18} className="text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          type="search"
          aria-label="Search actions"
          placeholder="Search actions"
          className="w-full bg-transparent text-fg placeholder:text-muted focus:outline-none"
        />
      </label>

      {ACTION_GROUPS.map((group) => {
        const items = matches.filter((a) => a.group === group);
        if (items.length === 0) return null;
        return (
          <section key={group}>
            <h3 className="mb-1 px-1 text-xs font-medium uppercase tracking-wider text-muted">
              {group}
            </h3>
            <ul>
              {items.map((a) => {
                const Icon = a.icon;
                const inRow = shortcuts.includes(a.id);
                return (
                  <li key={a.id} className="flex min-h-[56px] items-center gap-3 rounded-card px-1">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised">
                      <Icon size={18} />
                    </span>
                    <span className="flex-1">
                      <span className="block font-medium">{a.label}</span>
                      <span className="block text-sm text-muted">{a.description}</span>
                    </span>
                    {inRow ? (
                      <span className="text-xs text-muted">Shortcut</span>
                    ) : (
                      <button
                        onClick={() => pinShortcut(a.id)}
                        className="min-h-[44px] px-2 text-xs font-medium text-accent"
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
      {matches.length === 0 && (
        <p className="py-8 text-center text-sm text-muted">No actions match &ldquo;{query}&rdquo;.</p>
      )}
    </div>
  );
}
