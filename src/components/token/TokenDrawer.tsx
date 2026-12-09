"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Token } from "@/data/mock";
import { usePortfolio } from "@/lib/balanceService";
import { useAppStore } from "@/lib/store";
import { formatUsd } from "@/lib/format";
import {
  formatQty,
  maxSendable,
  networkAmounts,
  quoteSend,
  totalQty,
  unitPrice,
  type RouteStep,
} from "@/lib/sendRoute";
import { shares } from "@/components/AllocationBar";
import { HIDDEN } from "@/components/BalanceBlock";
import {
  ArrowLeftIcon,
  BridgeIcon,
  CashIcon,
  ChevronRightIcon,
  GlobeIcon,
  InfoIcon,
  SendIcon,
  SwapIcon,
} from "@/components/icons";
import { Skeleton, SkeletonRow } from "@/components/ui/Skeleton";

/** Pending pill for a send resolves after this long. */
export const SEND_RESOLVES_AFTER_MS = 4_000;

const SAMPLE_RECIPIENT = "0x8f3c9b1e4d2a7c6f0e5b3a9d8c7e6f5a4b3ca21c";

export type TokenDrawerProps = {
  symbol: string;
  /** sheet: opened over Home, closes with history back. page: /token/[symbol] loaded directly. */
  mode: "sheet" | "page";
};

type Draft = { amount: string; recipient: string; toNetwork: string };

const DEMO_AMOUNT: Record<string, string> = { eth: "0.002", usdc: "100" };
type Step = "overview" | "send" | "review";

/** Token drawer: total, spendable anywhere, actions, by-network breakdown, and a mocked Send flow. */
export function TokenDrawer({ symbol, mode }: TokenDrawerProps) {
  const { data, loading } = usePortfolio();
  const [step, setStep] = useState<Step>("overview");
  const [draft, setDraft] = useState<Draft | null>(null);

  if (loading || !data) return <TokenDrawerSkeleton />;

  const token = data.tokens.find((t) => t.symbol === symbol);
  if (!token) {
    return (
      <p className="py-6 text-sm text-secondary">
        This account does not hold {symbol.toUpperCase()}. Switch user state in Demo controls, or go
        back to Home.
      </p>
    );
  }

  const startSend = () => {
    const nets = networkAmounts(token);
    // Default to the network with the least on it, so the demo shows a bridge step.
    const smallest = [...nets].sort((a, b) => a.qty - b.qty)[0];
    setDraft(
      (d) =>
        d ?? {
          // Demo defaults that need a bridge to the smallest holding, so the Route step shows.
          amount: DEMO_AMOUNT[token.symbol] ?? "",
          recipient: "",
          toNetwork: smallest?.network ?? "",
        },
    );
    setStep("send");
  };

  if (step === "send" && draft) {
    return (
      <SendForm
        token={token}
        draft={draft}
        onChange={setDraft}
        onBack={() => setStep("overview")}
        onNext={() => setStep("review")}
      />
    );
  }
  if (step === "review" && draft) {
    return <Review token={token} draft={draft} mode={mode} onBack={() => setStep("send")} />;
  }
  return <Overview token={token} onSend={startSend} />;
}

export function TokenDrawerSkeleton() {
  return (
    <div className="space-y-4 py-2" aria-busy="true">
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-20 w-full" />
      <SkeletonRow />
      <SkeletonRow />
    </div>
  );
}

// ---------- Overview ----------

function Overview({ token, onSend }: { token: Token; onSend: () => void }) {
  const privacy = useAppStore((s) => s.privacyMode);
  const [notice, setNotice] = useState<string | null>(null);
  const nets = networkAmounts(token);
  const multi = nets.length > 1;
  const pct = shares(nets.map((n) => n.valueUsd));
  const money = (n: number) => (privacy ? HIDDEN : formatUsd(n));

  const largest = [...nets].sort((a, b) => b.qty - a.qty)[0];
  const spendableUsd = largest ? maxSendable(token, largest.network) * unitPrice(token) : token.valueUsd;

  const notBuilt = (what: string) => setNotice(`${what} is not part of this prototype. Send is.`);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-muted">{token.name}</p>
        <p className="font-display text-4xl font-semibold tracking-tight">{money(token.valueUsd)}</p>
        {nets.length > 0 && (
          <p className="mt-1 text-sm text-secondary">
            {privacy ? HIDDEN : formatQty(totalQty(token), token)}
            {multi && <span className="text-muted"> · on {nets.length} networks</span>}
          </p>
        )}
      </div>

      {multi && (
        <div className="flex gap-3 rounded-card border border-accent/30 bg-accent/10 p-3">
          <GlobeIcon size={18} className="mt-1 shrink-0 text-accent" />
          <p className="text-sm text-fg">
            <span className="font-semibold">Spendable anywhere:</span> send or swap up to{" "}
            {money(spendableUsd)} on any supported network. You won&apos;t need to bridge first.
          </p>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        <ActionButton label="Send" Icon={SendIcon} onClick={onSend} disabled={nets.length === 0} />
        <ActionButton label="Swap" Icon={SwapIcon} onClick={() => notBuilt("Swap")} />
        <ActionButton label="Sell to cash" Icon={CashIcon} onClick={() => notBuilt("Selling to cash")} />
      </div>
      <p aria-live="polite" className={notice ? "text-sm text-muted" : "sr-only"}>
        {notice}
      </p>

      {nets.length > 0 && (
        <section aria-labelledby="by-net-h">
          <h3 id="by-net-h" className="mb-2 font-display font-semibold">
            By network
          </h3>
          <ul className="divide-y divide-border rounded-card border border-border bg-raised px-4">
            {nets.map((n, i) => (
              <li key={n.network} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <span>
                    <span className="block font-medium">{n.network}</span>
                    <span className="block text-sm text-muted">
                      {privacy ? HIDDEN : `${n.amount} ${token.ticker}`}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-display">{money(n.valueUsd)}</span>
                    <span className="block text-sm text-muted">{pct[i]}%</span>
                  </span>
                </div>
                <div aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-border">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${pct[i]}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {multi && (
        <section aria-labelledby="how-h" className="flex gap-3 rounded-card border border-border p-3">
          <InfoIcon size={18} className="mt-1 shrink-0 text-muted" />
          <div className="text-sm">
            <h3 id="how-h" className="font-medium text-fg">
              How a cross-network send works
            </h3>
            <p className="mt-1 text-secondary">
              Pick the network the recipient should get it on. The wallet uses what you already have
              there first, then bridges the rest in the same send. You see one fee, approve once,
              and the recipient gets the exact amount.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

function ActionButton({
  label,
  Icon,
  onClick,
  disabled,
}: {
  label: string;
  Icon: typeof SendIcon;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex min-h-[64px] flex-col items-center justify-center gap-2 rounded-card border border-border bg-raised text-sm font-medium hover:bg-border/60 focus-visible:outline-2 focus-visible:outline-accent disabled:opacity-40"
    >
      <Icon size={20} />
      {label}
    </button>
  );
}

// ---------- Send: amount and recipient ----------

function StepHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="-ml-2 mb-3 flex items-center gap-1">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="flex h-[44px] w-[44px] items-center justify-center rounded-full text-secondary hover:bg-raised hover:text-fg"
      >
        <ArrowLeftIcon size={20} />
      </button>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
    </div>
  );
}

function SendForm({
  token,
  draft,
  onChange,
  onBack,
  onNext,
}: {
  token: Token;
  draft: Draft;
  onChange: (d: Draft) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const [touched, setTouched] = useState(false);
  const nets = networkAmounts(token);
  const amount = parseFloat(draft.amount) || 0;
  const quote = quoteSend(token, amount, draft.toNetwork);
  const max = maxSendable(token, draft.toNetwork);
  const usd = amount * unitPrice(token);

  const amountError =
    amount <= 0
      ? "Enter an amount."
      : !quote.affordable
        ? `That is more than you can send after fees. The most is ${formatQty(max, token)}.`
        : null;
  const recipientError = draft.recipient.trim().length < 3 ? "Enter an address or username." : null;
  const valid = !amountError && !recipientError;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTouched(true);
        if (valid) onNext();
      }}
      className="space-y-5"
    >
      <StepHeader title={`Send ${token.ticker}`} onBack={onBack} />

      <div>
        <label htmlFor="send-amount" className="text-sm font-medium text-secondary">
          Amount
        </label>
        <div className="mt-1 flex min-h-[56px] items-center gap-2 rounded-card border border-border bg-raised px-3 focus-within:border-accent">
          <input
            id="send-amount"
            inputMode="decimal"
            autoComplete="off"
            value={draft.amount}
            onChange={(e) => onChange({ ...draft, amount: e.target.value.replace(/[^0-9.]/g, "") })}
            aria-invalid={touched && !!amountError}
            aria-describedby="send-amount-help"
            placeholder="0"
            className="w-full bg-transparent font-display text-2xl text-fg placeholder:text-muted focus:outline-none"
          />
          <span className="text-secondary">{token.ticker}</span>
          <button
            type="button"
            onClick={() => onChange({ ...draft, amount: String(max) })}
            className="min-h-[44px] rounded-pill border border-border px-4 text-xs font-semibold text-accent hover:bg-accent/10"
          >
            Max
          </button>
        </div>
        <p id="send-amount-help" className={`mt-1 text-sm ${touched && amountError ? "text-loss" : "text-muted"}`}>
          {touched && amountError ? amountError : `About ${formatUsd(usd)} · you have ${formatQty(totalQty(token), token)}`}
        </p>
      </div>

      <div>
        <label htmlFor="send-to" className="text-sm font-medium text-secondary">
          Recipient
        </label>
        <input
          id="send-to"
          autoComplete="off"
          spellCheck={false}
          value={draft.recipient}
          onChange={(e) => onChange({ ...draft, recipient: e.target.value })}
          aria-invalid={touched && !!recipientError}
          aria-describedby={touched && recipientError ? "send-to-help" : undefined}
          placeholder="Address or username"
          className="mt-1 min-h-[52px] w-full rounded-card border border-border bg-raised px-3 text-fg placeholder:text-muted focus:border-accent focus:outline-none"
        />
        {touched && recipientError && (
          <p id="send-to-help" className="mt-1 text-sm text-loss">
            {recipientError}
          </p>
        )}
        {!draft.recipient && (
          <button
            type="button"
            onClick={() => onChange({ ...draft, recipient: SAMPLE_RECIPIENT })}
            className="min-h-[44px] text-sm font-medium text-accent"
          >
            Use a sample address
          </button>
        )}
      </div>

      <fieldset>
        <legend className="text-sm font-medium text-secondary">Recipient gets it on</legend>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {nets.map((n) => {
            const on = draft.toNetwork === n.network;
            return (
              <label
                key={n.network}
                className={`flex min-h-[48px] cursor-pointer items-center justify-center rounded-pill border text-sm font-medium ${
                  on ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"
                }`}
              >
                <input
                  type="radio"
                  name="to-network"
                  value={n.network}
                  checked={on}
                  onChange={() => onChange({ ...draft, toNetwork: n.network })}
                  className="sr-only"
                />
                {n.network}
              </label>
            );
          })}
        </div>
        <p className="mt-1 text-sm text-muted">
          {!(parseFloat(draft.amount) > 0)
            ? "Enter an amount to see if a bridge is needed."
            : quote.bridges > 0
              ? "Part of this comes from another network. The wallet bridges it for you."
              : "You already have enough on this network. No bridge needed."}
        </p>
      </fieldset>

      <button
        type="submit"
        className="min-h-[48px] w-full rounded-pill bg-accent font-semibold text-bg hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Review
      </button>
    </form>
  );
}

// ---------- Send: review ----------

const short = (addr: string) => (addr.length > 14 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr);

function stepText(s: RouteStep, token: Token, to: string) {
  switch (s.kind) {
    case "use":
      return `Use ${formatQty(s.amount, token)} you already have on ${s.network}`;
    case "bridge":
      return `Bridge ${formatQty(s.amount, token)} from ${s.from} to ${s.to}`;
    case "send":
      return `Send ${formatQty(s.amount, token)} to ${short(to)} on ${s.network}`;
  }
}

function Review({
  token,
  draft,
  mode,
  onBack,
}: {
  token: Token;
  draft: Draft;
  mode: "sheet" | "page";
  onBack: () => void;
}) {
  const router = useRouter();
  const startPendingTx = useAppStore((s) => s.startPendingTx);
  const amount = parseFloat(draft.amount) || 0;
  const quote = quoteSend(token, amount, draft.toNetwork);
  const qty = formatQty(amount, token);

  const confirm = () => {
    startPendingTx(`Sending ${qty}`, SEND_RESOLVES_AFTER_MS);
    if (mode === "sheet") {
      router.back();
      // Bring the pending pill (under the balance) into view.
      setTimeout(() => document.querySelector("[data-scroll]")?.scrollTo({ top: 0, behavior: "smooth" }), 50);
    } else {
      router.push("/home");
    }
  };

  return (
    <div className="space-y-4">
      <StepHeader title="Review send" onBack={onBack} />

      <p className="rounded-card border border-border bg-raised p-4 text-base leading-relaxed text-fg">
        You send {qty}. Recipient gets {qty} on {draft.toNetwork}.
      </p>

      <dl className="divide-y divide-border rounded-card border border-border px-4 text-sm">
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted">To</dt>
          <dd className="font-medium" title={draft.recipient}>
            {short(draft.recipient)}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-3">
          <dt className="text-muted">Network</dt>
          <dd className="font-medium">{draft.toNetwork}</dd>
        </div>
        <div className="py-3">
          <div className="flex justify-between gap-4">
            <dt className="text-muted">Fee, all in</dt>
            <dd className="font-medium">Up to {formatUsd(quote.feeUsd)}</dd>
          </div>
          <p className="mt-1 text-xs text-muted">
            Covers {quote.bridges > 0 ? "network and bridge fees" : "the network fee"}, with room for
            price moves. If it costs less, you pay less. Paid from your {token.ticker}, not from what
            the recipient gets.
          </p>
        </div>
      </dl>

      <details className="group rounded-card border border-border">
        <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
          <span className="flex items-center gap-2">
            <BridgeIcon size={16} className="text-muted" />
            Route
            <span className="font-normal text-muted">
              · {quote.steps.length} steps{quote.bridges > 0 ? `, ${quote.bridges} bridge` : ""}
            </span>
          </span>
          <ChevronRightIcon size={16} className="text-muted transition-transform group-open:rotate-90" />
        </summary>
        <ol className="space-y-3 px-4 pb-4 text-sm">
          {quote.steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  s.kind === "bridge" ? "bg-accent/15 text-accent" : "bg-raised text-secondary"
                }`}
              >
                {i + 1}
              </span>
              <span className="pt-1 text-secondary">
                {stepText(s, token, draft.recipient)}
                {s.kind === "bridge" && <span className="block text-xs text-muted">Usually under a minute</span>}
              </span>
            </li>
          ))}
        </ol>
      </details>

      <button
        type="button"
        onClick={confirm}
        className="min-h-[48px] w-full rounded-pill bg-accent font-semibold text-bg hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        Confirm send
      </button>
    </div>
  );
}
