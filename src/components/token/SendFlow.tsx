"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Token } from "@/data/mock";
import { useAppStore } from "@/lib/store";
import { leave, takeFrom } from "@/lib/fees";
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
import { ArrowLeftIcon, BridgeIcon, ChevronRightIcon } from "@/components/icons";

/** Pending pill for a send resolves after this long. */
export const SEND_RESOLVES_AFTER_MS = 4_000;

const SAMPLE_RECIPIENT = "0x8f3c9b1e4d2a7c6f0e5b3a9d8c7e6f5a4b3ca21c";

type Draft = { amount: string; recipient: string; toNetwork: string };

const DEMO_AMOUNT: Record<string, string> = { eth: "0.002", usdc: "100" };

/**
 * Mocked cross-network Send: amount and recipient, then review with the route.
 * Opened in a sheet from the token page. Confirming goes Home, where the
 * pending pill shows the send.
 */
export function SendFlow({ token, onClose }: { token: Token; onClose: () => void }) {
  const [step, setStep] = useState<"send" | "review">("send");
  const [draft, setDraft] = useState<Draft>(() => {
    const nets = networkAmounts(token);
    // Default to the network with the least on it, so the demo shows a bridge step.
    const smallest = [...nets].sort((a, b) => a.qty - b.qty)[0];
    return { amount: DEMO_AMOUNT[token.symbol] ?? "", recipient: "", toNetwork: smallest?.network ?? "" };
  });

  if (step === "review") return <Review token={token} draft={draft} onBack={() => setStep("send")} />;
  return <SendForm token={token} draft={draft} onChange={setDraft} onBack={onClose} onNext={() => setStep("review")} />;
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
      <StepHeader title="Amount and recipient" onBack={onBack} />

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

function Review({ token, draft, onBack }: { token: Token; draft: Draft; onBack: () => void }) {
  const router = useRouter();
  const startTx = useAppStore((s) => s.startTx);
  const amount = parseFloat(draft.amount) || 0;
  const quote = quoteSend(token, amount, draft.toNetwork);
  const qty = formatQty(amount, token);

  const confirm = () => {
    const networks = quote.steps.flatMap((s) => (s.kind === "bridge" ? [s.from] : []));
    const id = startTx({
      label: `Sending ${qty}`,
      resolveAfterMs: SEND_RESOLVES_AFTER_MS,
      effects: leave(token.symbol, takeFrom(token, amount + quote.feeToken, draft.toNetwork)),
      tx: {
        kind: "send",
        title: `Sent ${token.ticker}`,
        detail: `To ${short(draft.recipient)} · ${draft.toNetwork}`,
        amountUsd: Math.round(amount * unitPrice(token) * 100) / 100,
        direction: "out",
        symbol: token.symbol,
        gave: { label: qty, usd: amount * unitPrice(token) },
        got: { label: qty, network: draft.toNetwork },
        feeUsd: quote.feeUsd,
        networks: [...networks, draft.toNetwork],
        who: draft.recipient,
        why: `The fee came from your ${token.ticker}, on top of the ${qty} they received.`,
      },
    });
    router.push(`/receipt?id=${id}`);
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
