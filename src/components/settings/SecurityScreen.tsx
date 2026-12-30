"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Portfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";
import { marketBySymbol } from "@/lib/market";
import { useAppStore, usePersona } from "@/lib/store";
import { HIDDEN } from "@/components/BalanceBlock";
import { EmptyState, FlowGate, FlowPage, Fresh, primaryCls, RadioPills, secondaryCls, Warning } from "@/components/flow/kit";
import { CheckIcon, EyeIcon } from "@/components/icons";
import { SiteList } from "@/components/sites/SiteList";
import { TokenAvatar } from "@/components/TokenRow";
import { SwitchRow } from "@/components/ui/Switch";
import { Group, RowLink } from "./parts";

/** Lock, recovery phrase, approvals, tokens to review, and what leaves this device. */
export function SecurityScreen() {
  const see = useSearchParams().get("see");
  if (see === "phrase")
    return (
      <Fresh key={see}>
        <Phrase />
      </Fresh>
    );
  if (see === "approvals") return <Approvals />;
  if (see === "tokens")
    return (
      <FlowGate title="Tokens to review" what="your tokens">
        {(_, data) => <TokenReview data={data} />}
      </FlowGate>
    );
  if (see === "data") return <DataLeaving />;
  return <Overview />;
}

function Overview() {
  const settings = useAppStore((s) => s.settings);
  const set = useAppStore((s) => s.setSettings);
  const setLocked = useAppStore((s) => s.setLocked);
  const extension = useAppStore((s) => s.device === "extension");
  const checked = usePersona((p) => p.phraseChecked);
  const sites = usePersona((p) => p.sites);
  const hidden = usePersona((p) => p.hiddenTokens.length);
  const spending = sites.filter((s) => s.canSpend).length;
  const risky = sites.some((s) => s.risky);
  return (
    <FlowPage title="Security and privacy">
      <Group title="App lock">
        {!extension && <SwitchRow label="Face unlock" hint={settings.faceUnlock ? "Your passcode still works" : "You'll type your passcode"} on={settings.faceUnlock} onChange={(faceUnlock) => set({ faceUnlock })} />}
        <div className="px-4 py-3">
          <RadioPills
            legend="Lock when I leave the app"
            options={[
              { id: "now", label: "Right away" },
              { id: "5", label: "5 minutes" },
              { id: "30", label: "30 minutes" },
            ]}
            value={settings.lockAfter}
            onChange={(lockAfter) => set({ lockAfter })}
          />
        </div>
        <button type="button" onClick={() => setLocked(true)} className="min-h-[52px] w-full px-4 text-left font-medium text-accent hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
          Lock now
        </button>
      </Group>
      <Group title="Your wallet">
        <RowLink href="/security?see=phrase" label="Recovery phrase" hint={checked ? "Checked. You know where it is" : "Check that you still have it. 1 minute"} />
        <RowLink href="/security?see=approvals" label="Sites and approvals" hint={spending === 0 ? "Nothing can spend your tokens" : `${spending} can spend your tokens${risky ? ". One looks risky" : ""}`} warn={risky} />
        <RowLink href="/security?see=tokens" label="Tokens to review" hint={hidden ? `Unverified and hidden. ${hidden} hidden` : "Unverified and hidden"} />
      </Group>
      <Group title="Privacy">
        <RowLink href="/security?see=data" label="What leaves this device" hint={settings.shareUsage || settings.sharePerformance ? "You share some app data" : "Only what the wallet needs to work"} />
      </Group>
    </FlowPage>
  );
}

function Approvals() {
  const sites = usePersona((p) => p.sites);
  const [said, setSaid] = useState("");
  // Whatever can take the most comes first.
  const spend = sites.filter((s) => s.canSpend).sort((a, b) => Number(!!b.risky) - Number(!!a.risky));
  const see = sites.filter((s) => !s.canSpend);
  return (
    <FlowGate title="Sites and approvals" what="your sites">
      {() => (
        <FlowPage title="Sites and approvals">
          <p role="status" className={said ? "rounded-card border border-gain/30 bg-gain/10 px-4 py-3 text-sm" : "sr-only"}>
            {said}
          </p>
          {sites.length === 0 && <EmptyState title="Nothing has access" body="When you connect a site or let one spend a token, it shows here, and you can take it back." action={{ label: "Find sites", href: "/explore?room=visit" }} />}
          {spend.length > 0 && (
            <section>
              <h2 className="text-sm font-medium text-secondary">Can spend your tokens</h2>
              <p className="mt-1 text-sm text-muted">These don&apos;t need to ask you again. Remove any you don&apos;t use. It costs about 1¢.</p>
              <SiteList sites={spend} onRemoved={setSaid} />
            </section>
          )}
          {see.length > 0 && (
            <section>
              <h2 className="text-sm font-medium text-secondary">Can only see your address</h2>
              <SiteList sites={see} onRemoved={setSaid} />
            </section>
          )}
        </FlowPage>
      )}
    </FlowGate>
  );
}

function TokenReview({ data }: { data: Portfolio }) {
  const patch = useAppStore((s) => s.patch);
  const privacy = useAppStore((s) => s.privacyMode);
  const [said, setSaid] = useState("");
  const hide = (id: string, name: string, on: boolean) => {
    patch((p) => ({ hiddenTokens: on ? [...p.hiddenTokens, id] : p.hiddenTokens.filter((x) => x !== id) }));
    setSaid(on ? `${name} is hidden. It's still there if you want it back.` : `${name} shows on Home again.`);
  };
  const flagged = [
    ...data.tokens.filter((t) => t.unverified).map((t) => ({ id: t.symbol, ticker: t.ticker, name: t.name, valueUsd: t.valueUsd })),
    ...data.collectibles.filter((c) => c.unverified).map((c) => ({ id: c.id, ticker: "NFT", name: c.name, valueUsd: 0 })),
  ];
  const row = (t: { id: string; ticker: string; name: string; valueUsd: number }, on: boolean) => (
    <li key={t.id} className="flex min-h-[64px] items-center gap-3 px-3 py-2">
      <TokenAvatar symbol={t.id} ticker={t.ticker} size={36} />
      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-medium">{t.name}</span>
        <span className="block text-xs text-muted">{on ? (t.valueUsd > 0 ? (privacy ? HIDDEN : formatUsd(t.valueUsd)) : "Worth nothing you can use") : "Hidden"}</span>
      </span>
      <button type="button" onClick={() => hide(t.id, t.name, on)} aria-label={`${on ? "Hide" : "Show"} ${t.name}`} className="min-h-[44px] px-2 text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
        {on ? "Hide" : "Show"}
      </button>
    </li>
  );
  const list = "mt-2 divide-y divide-border rounded-card border border-border bg-surface";
  return (
    <FlowPage title="Tokens to review">
      <p role="status" className={said ? "rounded-card border border-gain/30 bg-gain/10 px-4 py-3 text-sm" : "sr-only"}>
        {said}
      </p>
      {flagged.length + data.hidden.length === 0 && <EmptyState title="Nothing to review" body="If a token you didn't ask for shows up, you can check it and hide it here." />}
      {flagged.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-secondary">Unverified</h2>
          <p className="mt-1 text-sm text-muted">Not on a list we trust. Ones you didn&apos;t ask for are often scams. Don&apos;t open links in their names or approve anything for them.</p>
          <ul className={list}>{flagged.map((t) => row(t, true))}</ul>
        </section>
      )}
      {data.hidden.length > 0 && (
        <section>
          <h2 className="text-sm font-medium text-secondary">Hidden</h2>
          <ul className={list}>{data.hidden.map((h) => row({ ...h, valueUsd: 0, ticker: marketBySymbol(h.id)?.ticker ?? h.ticker }, false))}</ul>
        </section>
      )}
    </FlowPage>
  );
}

function DataLeaving() {
  const settings = useAppStore((s) => s.settings);
  const set = useAppStore((s) => s.setSettings);
  const list = (items: [string, string][]) =>
    items.map(([k, v]) => (
      <div key={k} className="px-4 py-3">
        <p className="font-medium">{k}</p>
        <p className="mt-1 text-sm text-muted">{v}</p>
      </div>
    ));
  return (
    <FlowPage title="What leaves this device">
      <Group title="Always, because the wallet needs it">
        {list([
          ["Your address", "Sent to the networks to read your balance. Anyone can look up an address."],
          ["What you confirm", "Sends, swaps and votes are public on their network."],
          ["What you pay by card or bank", "Goes to the payment partner. We don't see card numbers."],
        ])}
      </Group>
      <Group title="Only if you turn it on">
        <SwitchRow label="Speed and crash reports" hint="Helps fix slow screens. No addresses or amounts" on={settings.sharePerformance} onChange={(sharePerformance) => set({ sharePerformance })} />
        <SwitchRow label="Which features you use" hint="Counts of taps. No addresses or amounts" on={settings.shareUsage} onChange={(shareUsage) => set({ shareUsage })} />
      </Group>
      <Group title="Never">
        {list([
          ["Your recovery phrase", "It stays on this device. We can't see it or get it back for you."],
          ["Why your Home looks the way it does", "Shortcuts and picks are worked out here, on your device."],
          ["Your contacts", "Names you save are only kept here."],
        ])}
      </Group>
    </FlowPage>
  );
}

// ---------- Recovery phrase ----------

/** Obviously not a real phrase: every word says so. */
const WORDS = ["apple", "boat", "candle", "desk", "engine", "feather", "garden", "hat", "island", "jar", "kite", "lamp"].map((w) => `fake-${w}`);
const ASK = [
  { at: 3, options: [1, 3, 8] },
  { at: 6, options: [6, 10, 0] },
  { at: 10, options: [2, 7, 10] },
];

function Phrase() {
  const patch = useAppStore((s) => s.patch);
  const checked = usePersona((p) => p.phraseChecked);
  const [step, setStep] = useState<"intro" | "words" | "quiz" | "done">("intro");
  const [shown, setShown] = useState(false);
  const [n, setN] = useState(0);
  const [wrong, setWrong] = useState(false);

  if (step === "done")
    return (
      <FlowPage title="Recovery phrase">
        <section role="status" className="flex flex-col items-center gap-3 py-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gain/15 text-gain">
            <CheckIcon size={28} strokeWidth={2.25} />
          </span>
          <h2 className="font-display text-xl font-semibold">All three right</h2>
          <p className="text-sm text-secondary">With a real phrase, this is how you&apos;d know you wrote it down correctly. Keep it on paper, somewhere only you can reach.</p>
        </section>
        <RowLinkDone />
      </FlowPage>
    );

  if (step === "quiz") {
    const q = ASK[n];
    return (
      <FlowPage title="Recovery phrase" subtitle={`Question ${n + 1} of ${ASK.length}`} onBack={() => setStep("words")}>
        <h2 className="font-display text-xl font-semibold">Which is word {q.at + 1}?</h2>
        <div className="space-y-2">
          {q.options.map((i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                if (i !== q.at) return setWrong(true);
                setWrong(false);
                if (n < ASK.length - 1) return setN(n + 1);
                patch({ phraseChecked: true });
                setStep("done");
              }}
              className={secondaryCls}
            >
              {WORDS[i]}
            </button>
          ))}
        </div>
        <p role="status" className="min-h-[20px] text-sm text-warning">
          {wrong && "Not that one. Try again, or go back and look."}
        </p>
      </FlowPage>
    );
  }

  if (step === "words")
    return (
      <FlowPage
        title="Recovery phrase"
        subtitle="Sample words"
        onBack={() => setStep("intro")}
        footer={
          <button
            type="button"
            className={primaryCls}
            onClick={() => {
              if (!shown) return setShown(true);
              setN(0);
              setWrong(false);
              setStep("quiz");
            }}
          >
            {shown ? "Test me on three of them" : "Show the sample words"}
          </button>
        }
      >
        <Warning>These are made-up placeholder words, not a real recovery phrase. They don&apos;t open anything.</Warning>
        {shown ? (
          <ol className="grid grid-cols-2 gap-2">
            {WORDS.map((w, i) => (
              <li key={w} className="flex min-h-[44px] items-center gap-2 rounded-card border border-border bg-surface px-3 text-sm">
                <span className="w-5 text-muted">{i + 1}</span>
                {w}
              </li>
            ))}
          </ol>
        ) : (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-card border border-border bg-surface p-6 text-center">
            <EyeIcon size={24} className="text-muted" />
            <p className="text-sm text-secondary">Hidden until you ask, in case someone is looking.</p>
          </div>
        )}
      </FlowPage>
    );

  return (
    <FlowPage
      title="Recovery phrase"
      footer={
        <button type="button" className={primaryCls} onClick={() => setStep("words")}>
          {checked ? "Check again" : "Start the check"}
        </button>
      }
    >
      <h2 className="font-display text-xl font-semibold">The only way back into your wallet</h2>
      <ul className="space-y-3 text-secondary">
        <li>It&apos;s 12 words. If you lose this device, they bring everything back.</li>
        <li>Anyone who has them can take everything, so never type them into a site or a chat.</li>
        <li>We never ask for them. Support won&apos;t either.</li>
      </ul>
      <p className="text-sm text-muted">This check uses sample words. Never type a real phrase into this demo.</p>
    </FlowPage>
  );
}

const RowLinkDone = () => (
  <Group>
    <RowLink href="/security" label="Back to Security and privacy" />
    <RowLink href="/home" label="Go to Home" />
  </Group>
);
