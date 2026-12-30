"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { MOCK, type Perp, type Suggestion, type Token } from "@/data/mock";
import { Header } from "@/components/Header";
import { BalanceBlock } from "@/components/BalanceBlock";
import { SystemBanner } from "@/components/SystemBanner";
import { PendingPill } from "@/components/PendingPill";
import { ShortcutRow } from "@/components/ShortcutRow";
import { SectionHeader } from "@/components/SectionHeader";
import { PositionCard } from "@/components/PositionCard";
import { TokenRow } from "@/components/TokenRow";
import { SuggestionCard } from "@/components/SuggestionCard";
import { ruleById, toSuggestion } from "@/lib/suggestions";
import { BottomNav } from "@/components/BottomNav";
import { BottomSheet } from "@/components/BottomSheet";
import { AllocationBar } from "@/components/AllocationBar";
import { ActionMenu } from "@/components/actions/ActionMenu";
import { DEFAULT_SHORTCUTS } from "@/lib/actions";

const holder = MOCK.holder;
const trader = MOCK.trader;
const [btc, eth] = trader.perps!.positions as [Perp, Perp];
const [p49ers, pArsenal] = holder.predictions;
const holderEth = holder.tokens[0];
const usdc = trader.tokens[0];
const op = holder.tokens[1];
const dai = holder.tokens.find((t) => t.symbol === "dai") as Token;

const fromRule = (id: string) => {
  const r = ruleById(id)!;
  return toSuggestion(r, r.sample);
};

const SAMPLE_SUGGESTIONS: Suggestion[] = [
  fromRule("idle-stable-to-musd"),
  fromRule("near-liquidation"),
  {
    id: "s-bridge",
    type: "consolidate-network",
    kind: "bridge",
    title: "Move your OP to one network",
    body: "You have small OP balances on 2 networks. Bridge them together to save on fees later. This is a bridge.",
    cta: "Review bridge",
  },
  {
    id: "s-lev",
    type: "try-perps",
    kind: "leverage",
    title: "Trade BTC with leverage",
    body: "Perps let you go long or short with up to 10x. Leverage can wipe out your margin quickly.",
    cta: "Learn about perps",
  },
];

const SECTIONS = [
  "Header",
  "BalanceBlock",
  "SystemBanner",
  "PendingPill",
  "ShortcutRow",
  "AllocationBar",
  "SectionHeader",
  "PositionCard",
  "TokenRow",
  "SuggestionCard",
  "BottomNav",
  "BottomSheet",
];

export function Gallery() {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted">Review</p>
            <h1 className="font-display text-2xl font-semibold">Components</h1>
          </div>
          <Link
            href="/home"
            className="flex min-h-[44px] items-center rounded-pill border border-border px-4 text-sm font-medium hover:bg-raised"
          >
            Open prototype
          </Link>
        </div>
        <nav aria-label="Components" className="mx-auto max-w-[1280px] overflow-x-auto px-6 pb-3">
          <ul className="flex gap-1">
            {SECTIONS.map((s) => (
              <li key={s}>
                <a
                  href={`#${s}`}
                  className="flex min-h-[44px] items-center whitespace-nowrap rounded-pill px-3 text-sm text-secondary hover:bg-raised hover:text-fg"
                >
                  {s}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="mx-auto flex max-w-[1280px] flex-col gap-16 px-6 py-10">
        <Section name="Header" note="Account switcher left. History, Notifications, Menu right. All icon buttons 44px.">
          <Specimen label="Default">
            <Header sticky={false} accountName="Account 1" unreadNotifications={2} />
          </Specimen>
          <Specimen label="No unread notifications">
            <Header sticky={false} accountName="Trading" unreadNotifications={0} />
          </Specimen>
          <Specimen label="Many unread (caps at 99+)">
            <Header sticky={false} accountName="Account 1" unreadNotifications={120} />
          </Specimen>
          <Specimen label="Loading">
            <Header sticky={false} accountName={null} />
          </Specimen>
        </Section>

        <Section name="BalanceBlock" note="Change to 2 decimals, freshness line, tap the number to hide amounts. Never shows $0 while loading.">
          <Specimen label="Interactive (tap the number)" pad>
            <InteractiveBalance />
          </Specimen>
          <Specimen label="Loss today (Holder)" pad>
            <BalanceBlock totalUsd={133.94} changeUsd={-0.1} changePct={-0.07} />
          </Specimen>
          <Specimen label="Gain today (Trader)" pad>
            <BalanceBlock totalUsd={4812.4} changeUsd={126.3} changePct={2.7} />
          </Specimen>
          <Specimen label="Empty wallet (New, no change line)" pad>
            <BalanceBlock totalUsd={0} showChange={false} updatedLabel="Updated just now" />
          </Specimen>
          <Specimen label="With open P&L (Trader)" pad>
            <BalanceBlock
              totalUsd={4812.4}
              changeUsd={126.3}
              changePct={2.7}
              extra={
                <p className="mt-1 text-sm text-secondary">
                  Open P&amp;L <span className="text-gain">+$88.40</span>
                </p>
              }
            />
          </Specimen>
          <Specimen label="Privacy mode" pad>
            <BalanceBlock totalUsd={133.94} changeUsd={-0.1} changePct={-0.07} privacy />
          </Specimen>
          <Specimen label="Refreshing" pad>
            <BalanceBlock totalUsd={133.94} changeUsd={-0.1} changePct={-0.07} refreshing />
          </Specimen>
          <Specimen label="Loading" pad>
            <BalanceBlock totalUsd={null} />
          </Specimen>
        </Section>

        <Section name="SystemBanner" note="Above the balance. Only safety alerts and live incidents. Never promos.">
          <Specimen label="Safety" pad>
            <SystemBanner
              variant="safety"
              message="We blocked a request from a site flagged as a scam. Your funds were not moved."
              action={{ label: "Review activity", href: "/history" }}
            />
          </Specimen>
          <Specimen label="Incident" pad>
            <SystemBanner variant="incident" message={trader.incident!.message} />
          </Specimen>
          <Specimen label="Incident that can be closed" pad>
            <SystemBanner variant="incident" message={trader.incident!.message} onClose={() => {}} />
          </Specimen>
          <Specimen label="Incident with action" pad>
            <SystemBanner
              variant="incident"
              message="Swaps on Network B are slower than usual. Pending swaps will still complete."
              action={{ label: "See status", onClick: () => {} }}
            />
          </Specimen>
        </Section>

        <Section name="PendingPill" note="Below the balance, only while a transaction is in flight. Disappears on confirm.">
          <Specimen label="Pending" pad>
            <PendingPill label="Buying Yes · Arsenal" href="/receipt" />
          </Specimen>
          <Specimen label="Confirmed (just before it hides)" pad>
            <PendingPill label="Buying Yes · Arsenal" status="confirmed" href="/receipt" />
          </Specimen>
          <Specimen label="Interactive (confirms after 2s)" pad>
            <InteractivePending />
          </Specimen>
        </Section>

        <Section name="ShortcutRow" note="4 buttons from the + menu. Users can pin their own.">
          <Specimen label="New and Holder default" pad>
            <ShortcutRow actions={DEFAULT_SHORTCUTS.holder} />
          </Specimen>
          <Specimen label="Trader default" pad>
            <ShortcutRow actions={DEFAULT_SHORTCUTS.trader} />
          </Specimen>
          <Specimen label="User pinned" pad>
            <ShortcutRow actions={["send", "receive", "sell", "scan"]} />
          </Specimen>
          <Specimen label="With caption" pad>
            <ShortcutRow actions={DEFAULT_SHORTCUTS.holder} caption="Your 4 shortcuts · everything else is in +" />
          </Specimen>
        </Section>

        <Section name="AllocationBar" note="Where the money is. Shares are whole numbers that always add up to 100.">
          <Specimen label="Holder" pad>
            <AllocationBar
              slices={[
                { label: "Predictions", valueUsd: 111.5, color: "var(--color-accent)" },
                { label: "Tokens", valueUsd: 22.44, color: "var(--color-gain)" },
              ]}
            />
          </Specimen>
          <Specimen label="Three slices" pad>
            <AllocationBar
              slices={[
                { label: "Perps", valueUsd: 3500, color: "var(--color-warning)" },
                { label: "Tokens", valueUsd: 1012.4, color: "var(--color-gain)" },
                { label: "Predictions", valueUsd: 300, color: "var(--color-accent)" },
              ]}
            />
          </Specimen>
          <Specimen label="Privacy mode" pad>
            <AllocationBar
              privacy
              slices={[
                { label: "Predictions", valueUsd: 111.5, color: "var(--color-accent)" },
                { label: "Tokens", valueUsd: 22.44, color: "var(--color-gain)" },
              ]}
            />
          </Specimen>
        </Section>

        <Section name="SectionHeader" note="Title with an optional subtotal or link.">
          <Specimen label="Title only" pad>
            <SectionHeader title="Get set up" />
          </Specimen>
          <Specimen label="With value" pad>
            <SectionHeader title="Positions" value="$111.50" />
          </Specimen>
          <Specimen label="With link" pad>
            <SectionHeader title="Tokens" action={{ label: "See all", href: "/home" }} />
          </Specimen>
        </Section>

        <Section name="PositionCard" note="Prediction and perp variants. Perps show size, entry and liquidation price, with a warning state near liquidation.">
          <Specimen label="Prediction · gain" pad>
            <PositionCard variant="prediction" position={p49ers} />
          </Specimen>
          <Specimen label="Prediction · loss" pad>
            <PositionCard variant="prediction" position={pArsenal} />
          </Specimen>
          <Specimen label="Prediction · linked" pad>
            <PositionCard variant="prediction" position={p49ers} href="/home" />
          </Specimen>
          <Specimen label="Perp · long, healthy" pad>
            <PositionCard variant="perp" position={btc} markPrice={48237.49} />
          </Specimen>
          <Specimen label="Perp · warning, with mark price" pad>
            <PositionCard variant="perp" position={eth} markPrice={1438.35} />
          </Specimen>
          <Specimen label="Perp · warning, with Add margin" pad>
            <PositionCard variant="perp" position={eth} markPrice={1438.35} action={{ label: "Add margin", onClick: () => {} }} />
          </Specimen>
          <Specimen label="Perp · warning, no mark price" pad>
            <PositionCard variant="perp" position={eth} />
          </Specimen>
          <Specimen label="Privacy mode" pad>
            <div className="space-y-2">
              <PositionCard variant="prediction" position={p49ers} privacy />
              <PositionCard variant="perp" position={btc} privacy />
            </div>
          </Specimen>
        </Section>

        <Section name="TokenRow" note="One row per asset. Grouped across networks with the all-networks badge.">
          <Specimen label="Single network" pad>
            <TokenRow token={op} onClick={() => {}} />
          </Specimen>
          <Specimen label="Single network · with note" pad>
            <TokenRow token={dai} onClick={() => {}} />
          </Specimen>
          <Specimen label="Grouped · 2 networks" pad>
            <TokenRow token={holderEth} href="/token/eth" />
          </Specimen>
          <Specimen label="Grouped · 3 networks · with note" pad>
            <TokenRow token={usdc} onClick={() => {}} />
          </Specimen>
          <Specimen label="Not tappable" pad>
            <TokenRow token={op} />
          </Specimen>
          <Specimen label="Privacy mode" pad>
            <TokenRow token={holderEth} onClick={() => {}} privacy />
          </Specimen>
        </Section>

        <Section name="SuggestionCard" note="One at a time, never above holdings. Says plainly if it is a swap, bridge or leverage. Safety ranks first and has no Not now.">
          {SAMPLE_SUGGESTIONS.map((s) => (
            <Specimen key={s.id} label={s.kind[0].toUpperCase() + s.kind.slice(1)} pad>
              <InteractiveSuggestion suggestion={s} />
            </Specimen>
          ))}
        </Section>

        <Section name="BottomNav" note="Current: Home, Explore, Money, Social and a floating +. Proposed: Home, Explore, Money, Activity, with actions in search.">
          <Specimen label="Home active">
            <BottomNav sticky={false} active="home" version="current" onPlus={() => {}} />
          </Specimen>
          <Specimen label="Explore active">
            <BottomNav sticky={false} active="explore" version="current" onPlus={() => {}} />
          </Specimen>
          <Specimen label="Proposed, Activity active">
            <BottomNav sticky={false} active="activity" version="proposed" />
          </Specimen>
        </Section>

        <Section name="BottomSheet" note="Drag handle, swipe or drag down to close, Escape to close, focus stays inside while open.">
          <Specimen label="Open (drag the handle down)">
            <SheetDemo initiallyOpen title="All actions">
              <ActionMenu />
            </SheetDemo>
          </Specimen>
          <Specimen label="Short content">
            <SheetDemo initiallyOpen={false} title="Hide amounts?">
              <p className="pb-4 text-sm text-secondary">
                Amounts will show as dots until you tap your balance again.
              </p>
              <button
                type="button"
                className="min-h-[44px] w-full rounded-pill bg-accent text-sm font-semibold text-bg"
              >
                Hide amounts
              </button>
            </SheetDemo>
          </Specimen>
        </Section>
      </main>
    </div>
  );
}

function Section({ name, note, children }: { name: string; note: string; children: ReactNode }) {
  return (
    <section id={name} aria-labelledby={`${name}-h`} className="scroll-mt-36">
      <h2 id={`${name}-h`} className="font-display text-xl font-semibold">
        {name}
      </h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">{note}</p>
      <div className="mt-5 flex flex-wrap items-start gap-6">{children}</div>
    </section>
  );
}

function Specimen({ label, pad, children }: { label: string; pad?: boolean; children: ReactNode }) {
  return (
    <figure className="w-[390px] max-w-full">
      <figcaption className="mb-2 text-xs font-medium text-secondary">{label}</figcaption>
      <div className={`relative overflow-hidden rounded-card border border-border bg-bg ${pad ? "p-4" : ""}`}>
        {children}
      </div>
    </figure>
  );
}

function InteractiveBalance() {
  const [privacy, setPrivacy] = useState(false);
  return (
    <BalanceBlock
      totalUsd={133.94}
      changeUsd={-0.1}
      changePct={-0.07}
      privacy={privacy}
      onTogglePrivacy={() => setPrivacy((p) => !p)}
    />
  );
}

function InteractivePending() {
  const [status, setStatus] = useState<"idle" | "pending" | "confirmed">("idle");
  const start = () => {
    setStatus("pending");
    setTimeout(() => setStatus("confirmed"), 2000);
    setTimeout(() => setStatus("idle"), 3200);
  };
  return status === "idle" ? (
    <button
      type="button"
      onClick={start}
      className="min-h-[44px] rounded-pill border border-border px-4 text-sm font-medium hover:bg-raised"
    >
      Start a transaction
    </button>
  ) : (
    <PendingPill label="Sending 0.002 ETH" status={status} href="/receipt" />
  );
}

function InteractiveSuggestion({ suggestion }: { suggestion: Suggestion }) {
  const [state, setState] = useState<"shown" | "muted" | "reviewed">("shown");
  if (state !== "shown") {
    return (
      <div className="flex min-h-[44px] items-center justify-between gap-3 text-sm text-muted">
        {state === "muted" ? "Hidden for 14 days." : "Review opened."}
        <button
          type="button"
          onClick={() => setState("shown")}
          className="min-h-[44px] px-2 font-medium text-accent"
        >
          Reset
        </button>
      </div>
    );
  }
  return (
    <SuggestionCard
      suggestion={suggestion}
      onReview={() => setState("reviewed")}
      onNotNow={() => setState("muted")}
    />
  );
}

function SheetDemo({
  initiallyOpen,
  title,
  children,
}: {
  initiallyOpen: boolean;
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <div className="relative h-[560px]">
      <div className="flex h-full items-center justify-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-[44px] rounded-pill border border-border px-4 text-sm font-medium hover:bg-raised"
        >
          Open sheet
        </button>
      </div>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={title}>
        {children}
      </BottomSheet>
    </div>
  );
}
