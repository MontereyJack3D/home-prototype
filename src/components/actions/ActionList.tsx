"use client";

import { useState } from "react";
import { CheckIcon } from "@/components/icons";
import { ACTION_GROUPS, actionById, type Action, type ActionId } from "@/lib/actions";
import { useAppStore } from "@/lib/store";

/**
 * Actions grouped as in SPEC.md. Each row says "Shortcut" if it is in the row, otherwise offers "Pin".
 * `solid` gives them the filled icon that marks an action in search.
 */
export function ActionList({ actions, onRun, solid = false }: { actions: Action[]; onRun: (id: ActionId) => void; solid?: boolean }) {
  const [notice, setNotice] = useState<string | null>(null);
  const shortcuts = useAppStore((s) => s.pinnedShortcuts[s.userState]);
  const pinShortcut = useAppStore((s) => s.pinShortcut);

  const pin = (id: ActionId, row: HTMLElement | null) => {
    const r = pinShortcut(id);
    // The Pin button turns into a "Shortcut" label; keep focus on that row instead of losing it.
    requestAnimationFrame(() => row?.querySelector("button")?.focus());
    const label = actionById(id).label;
    if (r.status === "added") setNotice(`${label} added to your shortcuts.`);
    if (r.status === "replaced")
      setNotice(`${label} is now a shortcut. It replaced ${actionById(r.replaced).label}, the one you use least.`);
  };

  return (
    <>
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

      <div className="flex flex-col gap-4">
        {ACTION_GROUPS.map((group) => {
          const items = actions.filter((a) => a.group === group);
          if (items.length === 0) return null;
          return (
            <section key={group} aria-label={group}>
              <h3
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
                        type="button"
                        onClick={() => onRun(a.id)}
                        className="flex min-h-[56px] flex-1 items-center gap-3 rounded-card px-1 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${solid ? "bg-accent text-bg" : "bg-raised"}`}>
                          <Icon size={18} strokeWidth={solid ? 2.25 : undefined} />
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
                          onClick={(e) => pin(a.id, e.currentTarget.closest("li"))}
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
      </div>
    </>
  );
}
