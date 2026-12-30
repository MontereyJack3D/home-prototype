"use client";

import { actionById, type ActionId } from "@/lib/actions";

export type ShortcutRowProps = {
  /** Exactly 4 action ids, picked from the + menu. */
  actions: ActionId[];
  onSelect?: (id: ActionId) => void;
  /** Actions that can't run right now, e.g. Send while offline. Shown dimmed. */
  paused?: ActionId[];
  /** Small line under the row, e.g. "Your 4 shortcuts · everything else is in +". */
  caption?: string;
};

/** Four shortcut buttons. Same action system as the + menu. */
export function ShortcutRow({ actions, onSelect, paused = [], caption }: ShortcutRowProps) {
  return (
    <div>
    <nav aria-label="Shortcuts" className="grid grid-cols-4 gap-2">
      {actions.slice(0, 4).map((id) => {
        const a = actionById(id);
        const Icon = a.icon;
        const off = paused.includes(id);
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect?.(id)}
            disabled={off}
            className="flex min-h-[44px] flex-col items-center gap-2 rounded-card py-2 hover:bg-raised disabled:opacity-40 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-raised text-fg">
              <Icon size={20} />
            </span>
            <span className="text-xs text-secondary">{a.short}</span>
          </button>
        );
      })}
    </nav>
    {caption && <p className="mt-2 text-center text-xs text-muted">{caption}</p>}
    </div>
  );
}
