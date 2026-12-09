"use client";

import { useAppStore, type UserState } from "@/lib/store";
import { derivePortfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";

const STATES: { id: UserState; label: string; hint: string }[] = [
  { id: "new", label: "New", hint: "Empty wallet, first session" },
  // Totals come from the balance service so they always match the phone.
  { id: "holder", label: "Holder", hint: `${formatUsd(derivePortfolio("holder").totals.totalUsd)}, mostly predictions` },
  { id: "trader", label: "Trader", hint: `${formatUsd(derivePortfolio("trader").totals.totalUsd)}, open perps` },
];

/** Desktop only. Hidden on a real phone. */
export function DemoControls() {
  const userState = useAppStore((s) => s.userState);
  const setUserState = useAppStore((s) => s.setUserState);
  const showBefore = useAppStore((s) => s.showBefore);
  const setShowBefore = useAppStore((s) => s.setShowBefore);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const firstMove = useAppStore((s) => s.firstMove);

  return (
    <aside
      aria-label="Demo controls"
      className="fixed inset-y-0 right-0 hidden w-[320px] flex-col gap-8 border-l border-border bg-surface p-6 lg:flex"
    >
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-muted">Prototype</p>
        <h2 className="mt-1 font-display text-xl font-semibold">Demo controls</h2>
      </div>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-medium text-secondary">User state</h3>
        <div role="radiogroup" aria-label="User state" className="flex flex-col gap-2">
          {STATES.map((s) => {
            const active = s.id === userState;
            return (
              <button
                key={s.id}
                role="radio"
                aria-checked={active}
                onClick={() => setUserState(s.id)}
                className={`flex min-h-[44px] flex-col items-start rounded-card border px-4 py-3 text-left transition-colors ${
                  active
                    ? "border-accent bg-raised"
                    : "border-border hover:bg-raised"
                }`}
              >
                <span className="font-medium">{s.label}</span>
                <span className="text-sm text-muted">
                  {s.id === "holder" && firstMove && active ? "Just finished onboarding" : s.hint}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-medium text-secondary">Compare</h3>
        <label className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-card border border-border px-4 py-3">
          <span>
            <span className="block font-medium">Show before / after</span>
            <span className="block text-sm text-muted">
              {showBefore ? "Showing before" : "Showing after"}
            </span>
          </span>
          <input
            type="checkbox"
            checked={showBefore}
            onChange={(e) => setShowBefore(e.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden
            className="relative h-7 w-12 rounded-full bg-border transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-fg after:transition-transform peer-checked:bg-accent peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-accent"
          />
        </label>
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-medium text-secondary">Reset</h3>
        <button
          type="button"
          onClick={resetDemo}
          className="min-h-[44px] rounded-card border border-border px-4 text-left text-sm hover:bg-raised"
        >
          Reset pins, usage and muted suggestions
        </button>
      </section>

      <p className="mt-auto text-xs leading-relaxed text-muted">
        Concept only. Not affiliated with any wallet brand. All balances are sample data.
      </p>
    </aside>
  );
}
