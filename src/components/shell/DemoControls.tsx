"use client";

import { useEffect, useState } from "react";
import { useAppStore, type Device, type NavVersion, type UserState } from "@/lib/store";
import { startingPortfolio, usePortfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";
import type { TraderDay } from "@/data/mock";
import { useSuggestions } from "@/lib/useSuggestions";
import type { RuleResult } from "@/lib/suggestions";
import { CONDITIONS } from "@/lib/condition";
import { resolveMarket } from "@/lib/resolve";
import { BEFORE_PROBLEMS } from "@/lib/beforeProblems";

const STATES: { id: UserState; label: string; hint: string }[] = [
  { id: "new", label: "New", hint: "Empty wallet, first session" },
  // Totals come from the balance service so they always match the phone.
  { id: "holder", label: "Holder", hint: `${formatUsd(startingPortfolio("holder").totals.totalUsd)}, mostly predictions` },
  { id: "trader", label: "Trader", hint: `${formatUsd(startingPortfolio("trader").totals.totalUsd)}, open perps` },
];

const NAVS: { id: NavVersion; label: string; hint: string }[] = [
  { id: "current", label: "Current", hint: "Home, Explore, Money, Social and +" },
  { id: "proposed", label: "Proposed", hint: "Home, Explore, Money, Activity" },
];

const DEVICES: { id: Device; label: string }[] = [
  { id: "mobile", label: "Mobile" },
  { id: "extension", label: "Extension" },
];

const DAYS: { id: TraderDay; label: string }[] = [
  { id: "steady", label: "Steady" },
  { id: "attention", label: "Needs attention" },
];

type Tab = "controls" | "suggestions";

/** Desktop only. Hidden on a real phone. */
export function DemoControls() {
  const [tab, setTab] = useState<Tab>("controls");
  // Warm the Before view so flipping the toggle is instant.
  useEffect(() => {
    import("@/components/home/BeforeHome");
  }, []);
  const tabs: { id: Tab; label: string }[] = [
    { id: "controls", label: "Controls" },
    { id: "suggestions", label: "Suggestions" },
  ];

  return (
    <aside
      aria-label="Demo controls"
      className="fixed inset-y-0 right-0 hidden w-[320px] flex-col border-l border-border bg-surface lg:flex"
    >
      <div className="px-6 pt-6">
        <p className="text-xs font-medium uppercase tracking-wider text-muted">Prototype</p>
        <h2 className="mt-1 font-display text-xl font-semibold">Demo controls</h2>
        <div role="tablist" aria-label="Demo controls sections" className="mt-4 flex gap-1 rounded-pill bg-raised p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              id={`demo-tab-${t.id}`}
              role="tab"
              aria-selected={tab === t.id}
              aria-controls={`demo-panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`min-h-[44px] flex-1 rounded-pill text-sm font-medium transition-colors ${
                tab === t.id ? "bg-surface text-fg" : "text-muted hover:text-fg"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div
        id={`demo-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`demo-tab-${tab}`}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto p-6"
      >
        {tab === "controls" ? <ControlsTab /> : <SuggestionsTab />}
      </div>
    </aside>
  );
}

function ControlsTab() {
  const userState = useAppStore((s) => s.userState);
  const setUserState = useAppStore((s) => s.setUserState);
  const showBefore = useAppStore((s) => s.showBefore);
  const setShowBefore = useAppStore((s) => s.setShowBefore);
  const navVersion = useAppStore((s) => s.navVersion);
  const setNavVersion = useAppStore((s) => s.setNavVersion);
  const condition = useAppStore((s) => s.condition);
  const device = useAppStore((s) => s.device);
  const setDevice = useAppStore((s) => s.setDevice);
  const setCondition = useAppStore((s) => s.setCondition);
  const resetDemo = useAppStore((s) => s.resetDemo);
  const day = useAppStore((s) => s.personas.trader.day);
  const setTraderDay = useAppStore((s) => s.setTraderDay);
  const restartNew = useAppStore((s) => s.restartNew);
  const started = useAppStore((s) => s.personas.new.ledger.length + s.personas.new.pending.length > 0);

  return (
    <div className="flex flex-1 flex-col gap-8">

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
                onClick={() => (s.id === "new" && active ? restartNew() : setUserState(s.id))}
                className={`flex min-h-[44px] flex-col items-start rounded-card border px-4 py-3 text-left transition-colors ${
                  active
                    ? "border-accent bg-raised"
                    : "border-border hover:bg-raised"
                }`}
              >
                <span className="font-medium">{s.label}</span>
                <span className="text-sm text-muted">
                  {s.id === "new" && started ? (active ? "Tap again to start over" : "Picks up where you left off") : s.hint}
                </span>
              </button>
            );
          })}
        </div>
        {userState === "trader" && (
          <>
            <h4 id="day-h" className="text-sm font-medium text-secondary">Trader&apos;s day</h4>
            <div role="radiogroup" aria-labelledby="day-h" className="grid grid-cols-2 gap-2">
              {DAYS.map((d) => (
                <button
                  key={d.id}
                  role="radio"
                  aria-checked={d.id === day}
                  onClick={() => d.id !== day && setTraderDay(d.id)}
                  className={`min-h-[44px] rounded-card border px-3 py-2 text-left text-sm transition-colors ${
                    d.id === day ? "border-accent bg-raised" : "border-border hover:bg-raised"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <p className="text-sm text-muted">{day === "steady" ? "No alerts, nothing at risk." : "An incident, a risky approval and a short near liquidation."} Switching starts the Trader over.</p>
          </>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-medium text-secondary">Navigation bar</h3>
        <div role="radiogroup" aria-label="Navigation bar" className="flex flex-col gap-2">
          {NAVS.map((n) => {
            const active = n.id === navVersion && !showBefore;
            return (
              <button
                key={n.id}
                role="radio"
                aria-checked={active}
                onClick={() => setNavVersion(n.id)}
                className={`flex min-h-[44px] flex-col items-start rounded-card border px-4 py-3 text-left transition-colors ${
                  active ? "border-accent bg-raised" : "border-border hover:bg-raised"
                }`}
              >
                <span className="font-medium">{n.label}</span>
                <span className="text-sm text-muted">{n.hint}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h3 id="device-h" className="text-sm font-medium text-secondary">Device</h3>
        <div role="radiogroup" aria-labelledby="device-h" className="grid grid-cols-2 gap-2">
          {DEVICES.map((d) => (
            <button
              key={d.id}
              role="radio"
              aria-checked={d.id === device}
              onClick={() => setDevice(d.id)}
              className={`min-h-[44px] rounded-card border px-3 py-2 text-left text-sm transition-colors ${
                d.id === device ? "border-accent bg-raised" : "border-border hover:bg-raised"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-muted">{device === "extension" ? "The same app in a panel on top of a sample site." : "The app on a phone."}</p>
      </section>

      <section className="flex flex-col gap-3">
        <h3 id="cond-h" className="text-sm font-medium text-secondary">When things go wrong</h3>
        <div role="radiogroup" aria-labelledby="cond-h" className="grid grid-cols-2 gap-2">
          {CONDITIONS.map((c) => {
            const active = c.id === condition;
            return (
              <button
                key={c.id}
                role="radio"
                aria-checked={active}
                onClick={() => setCondition(c.id)}
                className={`min-h-[44px] rounded-card border px-3 py-2 text-left text-sm transition-colors ${
                  active ? "border-accent bg-raised" : "border-border hover:bg-raised"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
        <p className="text-sm text-muted">{CONDITIONS.find((c) => c.id === condition)?.hint}. Works on every screen.</p>
      </section>

      <DecideMarkets />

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
        {showBefore && (
          <ol aria-label="Problems marked in the Before view" className="flex flex-col gap-2">
            {BEFORE_PROBLEMS.map((p) => (
              <li key={p.n} className="flex gap-2 text-sm">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-callout text-xs font-bold text-bg">
                  {p.n}
                </span>
                <span>
                  <span className="font-medium">{p.title}.</span>{" "}
                  <span className="text-muted">{p.why}</span>
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-medium text-secondary">Reset</h3>
        <button
          type="button"
          onClick={resetDemo}
          className="min-h-[44px] rounded-card border border-border px-4 text-left text-sm hover:bg-raised"
        >
          Reset every balance, pin and setting
        </button>
      </section>

      <p className="mt-auto text-xs leading-relaxed text-muted">
        Concept only. Not affiliated with any wallet brand. All balances are sample data.
      </p>
    </div>
  );
}

/** Ends an open prediction, so both endings can be shown. */
function DecideMarkets() {
  const { data } = usePortfolio();
  const open = data?.predictions ?? [];
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-sm font-medium text-secondary">Decide a prediction</h3>
      {open.length === 0 && <p className="text-sm text-muted">No open predictions for this user. Reset brings them back.</p>}
      {open.map((p) => (
        <div key={p.id} className="flex items-center gap-2 rounded-card border border-border py-1 pl-4 pr-2">
          <span className="min-w-0 flex-1 text-sm">
            {p.market} <span className="text-muted">· {p.side}</span>
          </span>
          {(["Won", "Lost"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-label={`Decide ${p.market} as ${r.toLowerCase()}`}
              onClick={() => resolveMarket(p.marketId, (r === "Won") === (p.side === "Yes") ? "Yes" : "No")}
              className="min-h-[44px] rounded-card px-2 text-sm font-medium text-accent hover:bg-raised"
            >
              {r}
            </button>
          ))}
        </div>
      ))}
    </section>
  );
}

const STATUS: Record<RuleResult["status"], { label: string; cls: string }> = {
  fires: { label: "Fires", cls: "text-gain" },
  muted: { label: "Muted", cls: "text-warning" },
  "first-session": { label: "Held back", cls: "text-warning" },
  "no-trigger": { label: "Doesn't fire", cls: "text-muted" },
  "other-state": { label: "Not for this state", cls: "text-muted" },
};

function SuggestionsTab() {
  const userState = useAppStore((s) => s.userState);
  const { data } = usePortfolio();
  const { results, safety, growth } = useSuggestions(data);
  const forced = useAppStore((s) => s.forcedSuggestion);
  const force = useAppStore((s) => s.forceSuggestion);
  const unmute = useAppStore((s) => s.unmuteSuggestion);
  const label = STATES.find((s) => s.id === userState)?.label;

  if (!data) return <p className="text-sm text-muted">Loading…</p>;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-secondary">
        Every rule, in rank order, checked against <span className="font-medium text-fg">{label}</span>. Safety
        alerts show under the balance; the top growth suggestion shows after the token list.
      </p>

      {forced && (
        <div className="flex items-center justify-between gap-3 rounded-card border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
          <span>Forcing a suggestion on Home</span>
          <button type="button" onClick={() => force(null)} className="min-h-[44px] font-medium text-accent">
            Stop forcing
          </button>
        </div>
      )}

      <ol className="flex flex-col gap-2">
        {results.map(({ rule, status, why }) => {
          const onHome = safety.some((s) => s.id === rule.id) || growth?.id === rule.id;
          const isForced = forced === rule.id;
          const st = STATUS[status];
          return (
            <li
              key={rule.id}
              className={`rounded-card border px-3 py-3 ${onHome ? "border-accent bg-raised" : "border-border"}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-medium leading-snug">{rule.name}</span>
                <span
                  className={`shrink-0 rounded-pill px-2 py-1 text-[11px] font-medium ${
                    rule.type === "safety" ? "bg-loss/10 text-loss" : "bg-raised text-secondary"
                  }`}
                >
                  {rule.type === "safety" ? "Safety" : "Growth"}
                </span>
              </div>
              <p className="mt-1 text-xs">
                {onHome ? (
                  <span className="font-medium text-accent">{isForced ? "On Home (forced)" : "On Home"}</span>
                ) : (
                  <span className={`font-medium ${st.cls}`}>{st.label}</span>
                )}
                <span className="text-muted"> · {why}</span>
              </p>
              <p className="mt-1 font-mono text-[11px] text-muted">
                {rule.states.join(" · ")} · {rule.metric}
              </p>
              <div className="mt-2 flex gap-3">
                <button
                  type="button"
                  aria-pressed={isForced}
                  aria-label={`${isForced ? "Stop showing" : "Show"} ${rule.name} on Home`}
                  onClick={() => force(isForced ? null : rule.id)}
                  className="min-h-[44px] text-xs font-medium text-accent hover:underline"
                >
                  {isForced ? "Stop showing" : "Show on Home"}
                </button>
                {status === "muted" && (
                  <button
                    type="button"
                    onClick={() => unmute(rule.id)}
                    className="min-h-[44px] text-xs font-medium text-secondary hover:underline"
                  >
                    Unmute
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
