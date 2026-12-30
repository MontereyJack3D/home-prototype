"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { LOOKALIKE_ADDRESS } from "@/data/accounts";
import type { Token } from "@/data/mock";
import type { Portfolio } from "@/lib/balanceService";
import { amountText, mostMovable, planFee, qtyOf, spendEffects, type FeePlan } from "@/lib/fees";
import { formatUsd } from "@/lib/format";
import type { Effect } from "@/lib/ledger";
import { formatAmount, formatTokenQty, marketBySymbol, shortAddress, type MarketInfo } from "@/lib/market";
import { networkById } from "@/lib/networks";
import { checkRecipient, knownPeople, type Known, type Recipient } from "@/lib/recipients";
import { quoteSend, type RouteStep, type SendQuote } from "@/lib/sendRoute";
import { useAppStore, usePersona } from "@/lib/store";
import { ConditionBanner } from "@/components/ConditionNotice";
import { AlertTriangleIcon, BridgeIcon, CheckIcon, ChevronRightIcon, CopyIcon, QrIcon, UsersIcon, WalletIcon } from "@/components/icons";
import {
  AmountBox,
  FlowGate,
  FlowPage,
  Fresh,
  heldItem,
  MainButton,
  NothingYet,
  QuickShares,
  RadioPills,
  ReviewDetails,
  TokenChooser,
  useConfirm,
  useMoney,
  Warning,
  type Problem,
} from "@/components/flow/kit";
import { ReviewRow, scrollPhoneToTop } from "@/components/onboarding/parts";

const FRESH_SAMPLE = "0x4e19a7c25d08b3f6e1c94a7b2d50f8e3c6b91a02";

/**
 * Send. Picks a token first, largest first, then amount and recipient, then review.
 * A link or a scanned code can fill in any of them: ?token=usdc&to=0x…&amount=5
 */
export function SendFlow() {
  const params = useSearchParams();
  return (
    <Fresh key={params.toString()}>
      <FlowGate title="Send" what="your tokens">
        {(spend) => <Start spend={spend} />}
      </FlowGate>
    </Fresh>
  );
}

function Start({ spend }: { spend: Portfolio }) {
  const router = useRouter();
  const params = useSearchParams();
  const symbol = params.get("token");
  const asked = symbol ? marketBySymbol(symbol) : undefined;
  const token = spend.tokens.find((t) => t.symbol === symbol);
  const carry = (s: string) => {
    const p = new URLSearchParams(params);
    p.set("token", s);
    return `/send?${p}`;
  };

  if (spend.tokens.length === 0)
    return (
      <FlowPage title="Send">
        <ConditionBanner />
        <NothingYet spend={spend} title="Nothing to send yet" body="Add some tokens first, or ask someone to send you some." />
      </FlowPage>
    );
  if (token) return <SendToken token={token} spend={spend} />;
  return (
    <FlowPage title="Send" subtitle="Pick what to send">
      <ConditionBanner />
      {asked && (
        <Warning>
          You don&apos;t have any {asked.ticker}. Pick something else to send, or{" "}
          <button type="button" onClick={() => router.push(`/swap?to=${asked.symbol}`)} className="min-h-[44px] font-medium text-accent underline">
            swap for {asked.ticker}
          </button>{" "}
          first.
        </Warning>
      )}
      <TokenChooser owned={spend.tokens.map(heldItem)} onPick={(s) => router.push(carry(s))} />
    </FlowPage>
  );
}

// ---------- Amount and recipient ----------

type Reviewing = { qty: number; quote: SendQuote; to: Extract<Recipient, { ok: true }>; network: string };

function SendToken({ token, spend }: { token: Token; spend: Portfolio }) {
  const router = useRouter();
  const params = useSearchParams();
  const money = useMoney();
  const contacts = usePersona((p) => p.contacts);
  const recents = usePersona((p) => p.recents);
  const off = useAppStore((s) => s.settings.networksOff);
  const m = marketBySymbol(token.symbol)!;
  const known = knownPeople(contacts, recents, spend.accounts.filter((a) => !a.current));

  const [text, setText] = useState(params.get("amount") ?? "");
  const [maxed, setMaxed] = useState(false);
  const [to, setTo] = useState(params.get("to") ?? "");
  const [checked, setChecked] = useState(false);
  const [toNet, setToNet] = useState<string | null>(null);
  const [feeToken, setFeeToken] = useState<string | null>(null);
  const [review, setReview] = useState<Reviewing | null>(null);

  // Start on the network that already has the most, so nothing has to move.
  const held = [...token.networks!].sort((a, b) => (b.qty ?? 0) - (a.qty ?? 0));
  const nets = Array.from(new Set([...held.map((n) => n.network), ...m.networks.filter((n) => !off.includes(n))])).filter(
    // Network S uses a different address format, so it is never offered for an address that can't exist there.
    (n) => n !== "Network S" || m.networks.length === 1,
  );
  const network = toNet ?? nets[0];
  const all = qtyOf(token);
  const full = quoteSend(token, all, network);
  const most = mostMovable(spend.tokens, token, full.feeNetwork, full.feeUsd, feeToken);
  const qty = maxed ? most : parseFloat(text) || 0;
  const quote = quoteSend(token, Math.min(qty, all), network);
  const fee = planFee(spend.tokens, quote.feeNetwork, quote.feeUsd, { symbol: token.symbol, qty }, feeToken);
  const who = checkRecipient(to, known);

  const pickShare = (share: number) => {
    setMaxed(share === 1);
    setText(amountText(share === 1 ? most : all * share, m.priceUsd));
  };
  const theMost = { label: `Use the most you can: ${formatAmount(most, m.priceUsd)}`, run: () => pickShare(1) };
  const feeTicker = networkById(quote.feeNetwork);

  const problem: Problem | null =
    most <= 0
      ? { text: `The ${formatUsd(quote.feeUsd)} fee is more than this ${m.ticker} is worth.`, fix: { label: `Add some ${feeTicker.feeTicker} for fees`, run: () => router.push(`/buy?token=${feeTicker.feeSymbol}`) } }
      : qty <= 0
        ? { text: "Enter how much to send.", fix: { label: "Use half", run: () => pickShare(0.5) } }
        : qty > all + 1e-9
          ? { text: `You have ${formatTokenQty(all, m)}.`, fix: theMost }
          : !fee.pay || (fee.pay.symbol === token.symbol && qty + fee.pay.qty > all + 1e-9)
            ? { text: "That leaves nothing to pay the network fee.", fix: theMost }
            : !who.ok
              ? { text: who.why, fix: to ? { label: "Clear it", run: () => setTo("") } : { label: "Choose who gets it", run: () => document.getElementById("send-to")?.focus() } }
              : who.lookalike && !checked
                ? { text: "Check the warning about this address first.", fix: { label: "Use the address you know", run: () => setTo(who.lookalike!.address) } }
                : null;

  if (review)
    return (
      <Review
        token={token}
        m={m}
        spend={spend}
        r={review}
        fee={planFee(spend.tokens, review.quote.feeNetwork, review.quote.feeUsd, { symbol: token.symbol, qty: review.qty }, feeToken)}
        onFee={setFeeToken}
        onBack={() => setReview(null)}
      />
    );

  return (
    <FlowPage
      title={`Send ${m.ticker}`}
      footer={
        <MainButton
          networks={quote.steps.flatMap((s) => (s.kind === "bridge" ? [s.from, s.to] : [s.network]))}
          problem={problem}
          onClick={() => {
            if (!who.ok) return;
            setReview({ qty, quote, to: who, network });
            scrollPhoneToTop();
          }}
        >
          Review
        </MainButton>
      }
    >
      <ConditionBanner />
      <AmountBox
        label="Amount"
        value={text}
        invalid={qty > all + 1e-9}
        onChange={(v) => {
          setText(v);
          setMaxed(false);
        }}
        token={m}
        onToken={() => router.push("/send")}
        below={`${qty > 0 ? `About ${formatUsd(qty * m.priceUsd)} · ` : ""}You have ${money(token.valueUsd)}`}
      />
      <QuickShares onPick={pickShare} />
      <To value={to} onChange={(v) => { setTo(v); setChecked(false); }} known={known} who={who} />
      {who.ok && who.lookalike && <LookalikeWarning who={who} checked={checked} onChecked={setChecked} onUseKnown={() => setTo(who.lookalike!.address)} />}
      {who.ok && who.first && !who.lookalike && (
        <Warning>
          <strong>You haven&apos;t sent here before.</strong> Compare the whole address with the person it belongs to. Sending a small amount first is a safe way to check.
        </Warning>
      )}
      {nets.length > 1 && (
        <div>
          <RadioPills legend="They get it on" options={nets.map((n) => ({ id: n, label: n }))} value={network} onChange={setToNet} />
          <p className="mt-2 text-sm text-muted">
            {qty <= 0
              ? "Ask them which network they use if you aren't sure."
              : quote.bridges > 0
                ? `Some of this is on another network. We move it to ${network} for you in the same step.`
                : `You already have enough on ${network}, so nothing has to move first.`}
          </p>
        </div>
      )}
    </FlowPage>
  );
}

const KIND_ICON = { own: WalletIcon, contact: UsersIcon, recent: CopyIcon };

export function To({ value, onChange, known, who }: { value: string; onChange: (v: string) => void; known: Known[]; who: Recipient }) {
  const router = useRouter();
  const extension = useAppStore((s) => s.device === "extension");
  return (
    <div>
      <label htmlFor="send-to" className="text-sm font-medium text-secondary">
        To
      </label>
      <div className="mt-1 flex min-h-[52px] items-center rounded-card border border-border bg-raised pl-3 focus-within:border-accent">
        <input id="send-to" value={value} onChange={(e) => onChange(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Name or address" className="w-full min-w-0 bg-transparent py-3 text-fg placeholder:text-muted focus:outline-none" />
        {!extension && <button type="button" onClick={() => router.push("/scan")} aria-label="Scan a QR code" className="flex h-[48px] w-[48px] shrink-0 items-center justify-center text-secondary hover:text-fg focus-visible:outline-2 focus-visible:outline-accent">
          <QrIcon size={20} />
        </button>}
      </div>
      {who.ok && who.known && (
        <p className="mt-2 flex items-center gap-2 text-sm text-gain">
          <CheckIcon size={16} strokeWidth={2.25} />
          {who.known.kind === "own" ? `Your ${who.name} account` : who.name ? `${who.name}, in your contacts` : "You've sent here before"} · {shortAddress(who.address)}
        </p>
      )}
      {!value && (
        <>
          {known.length > 0 && (
            <ul aria-label="People and accounts" className="mt-2 divide-y divide-border rounded-card border border-border">
              {known.map((k) => {
                const Icon = KIND_ICON[k.kind];
                return (
                  <li key={k.id}>
                    <button type="button" onClick={() => onChange(k.kind === "own" || k.name ? k.name : k.address)} className="flex min-h-[56px] w-full items-center gap-3 rounded-card px-3 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-raised text-secondary">
                        <Icon size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{k.name || shortAddress(k.address)}</span>
                        <span className="block text-sm text-muted">{k.kind === "own" ? "Your account" : k.kind === "contact" ? `Contact · ${shortAddress(k.address)}` : "Sent to before"}</span>
                      </span>
                      <ChevronRightIcon size={16} className="text-muted" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-2 flex flex-wrap gap-x-4">
            <span className="flex min-h-[44px] items-center text-sm text-muted">Try a sample:</span>
            <button type="button" onClick={() => onChange(FRESH_SAMPLE)} className="min-h-[44px] text-sm font-medium text-accent">
              New address
            </button>
            {known.some((k) => k.kind === "recent") && (
              <button type="button" onClick={() => onChange(LOOKALIKE_ADDRESS)} className="min-h-[44px] text-sm font-medium text-accent">
                Look-alike address
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** Shows both addresses with the part that differs marked. */
export function LookalikeWarning({ who, checked, onChecked, onUseKnown }: { who: Extract<Recipient, { ok: true }>; checked: boolean; onChecked: (v: boolean) => void; onUseKnown: () => void }) {
  const known = who.lookalike!;
  const line = (a: string) => (
    <span className="mt-1 block font-mono text-xs leading-relaxed break-all">
      {a.slice(0, 6)}
      <span className="bg-loss/20 text-loss">{a.slice(6, -4)}</span>
      {a.slice(-4)}
    </span>
  );
  return (
    <section role="alert" className="rounded-card border border-loss/50 bg-loss/10 p-4 text-sm">
      <h2 className="flex items-center gap-2 font-semibold">
        <AlertTriangleIcon size={18} className="text-loss" />
        This is not the address you know
      </h2>
      <p className="mt-1 text-secondary">The start and end match {known.name || "one you have used"}, but the middle is different. Scammers make addresses like this on purpose.</p>
      <p className="mt-3 text-xs text-muted">You entered</p>
      {line(who.address)}
      <p className="mt-2 text-xs text-muted">You&apos;ve used</p>
      {line(known.address)}
      <button type="button" onClick={onUseKnown} className="mt-3 min-h-[44px] w-full rounded-pill bg-raised font-semibold hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent">
        Use the address I know
      </button>
      <label className="mt-1 flex min-h-[44px] cursor-pointer items-center gap-3">
        <input type="checkbox" checked={checked} onChange={(e) => onChecked(e.target.checked)} className="h-5 w-5 accent-[var(--color-accent)]" />I checked every character, and this one is right
      </label>
    </section>
  );
}

// ---------- Review ----------

function stepText(s: RouteStep, m: MarketInfo, to: string) {
  const q = formatTokenQty(s.amount, m);
  switch (s.kind) {
    case "use":
      return `Use ${q} you already have on ${s.network}`;
    case "bridge":
      return `Move ${q} from ${s.from} to ${s.to}`;
    case "send":
      return `Send ${q} to ${to} on ${s.network}`;
  }
}

function Review({ token, m, spend, r, fee, onFee, onBack }: { token: Token; m: MarketInfo; spend: Portfolio; r: Reviewing; fee: FeePlan; onFee: (s: string) => void; onBack: () => void }) {
  const confirm = useConfirm();
  const patch = useAppStore((s) => s.patch);
  const recordUse = useAppStore((s) => s.recordUse);
  const { quote, qty, to, network } = r;
  const text = formatTokenQty(qty, m);
  const name = to.name ?? shortAddress(to.address);
  const networks = Array.from(new Set(quote.steps.flatMap((s) => (s.kind === "bridge" ? [s.from, s.to] : [s.network]))));
  const usd = qty * m.priceUsd;

  const send = () => {
    recordUse("send");
    const arrive: Effect[] = to.accountId ? [{ t: "token", symbol: m.symbol, network, qty, account: to.accountId }] : [];
    if (!to.accountId) patch((p) => ({ recents: [to.address, ...p.recents.filter((x) => x !== to.address)] }));
    confirm({
      label: `Sending ${text}`,
      resolveAfterMs: quote.bridges ? 7_000 : 5_000,
      effects: [...spendEffects(spend.tokens, token.symbol, qty, fee, network), ...arrive],
      tx: {
        kind: "send",
        title: `Sent ${m.ticker} to ${name}`,
        detail: `${text} · ${network}`,
        amountUsd: Math.round(usd * 100) / 100,
        direction: "out",
        symbol: m.symbol,
        gave: { label: text, usd },
        got: { label: text, usd, network },
        feeUsd: quote.feeUsd,
        networks,
        who: to.name ?? to.address,
        why: `${quote.bridges ? `Part of it was on another network, so we moved it to ${network} first. ` : ""}They got the full ${text}. ${fee.why}`,
        retry: `/send?token=${m.symbol}&to=${encodeURIComponent(to.name ?? to.address)}&amount=${amountText(qty, m.priceUsd)}`,
        next: { label: "Send again", href: `/send?to=${encodeURIComponent(to.name ?? to.address)}` },
      },
    });
  };

  return (
    <FlowPage
      title="Review send"
      onBack={onBack}
      footer={
        <MainButton networks={networks} onClick={send} problem={fee.pay ? null : { text: "Nothing left to pay the fee.", fix: { label: "Change the amount", run: onBack } }}>
          Send {text}
        </MainButton>
      }
    >
      {to.lookalike && <Warning>This address looks like one you know, but it isn&apos;t the same. You said you checked it.</Warning>}
      <ReviewDetails
        leavesLabel="You send"
        leaves={{ value: text, note: `About ${formatUsd(usd)}` }}
        arrivesLabel="They get"
        arrives={{ value: text, note: `On ${network}. The fee is separate, so they get all of it.` }}
        feeUsd={quote.feeUsd}
        fee={fee}
        onFee={onFee}
        takes={quote.bridges ? "About a minute" : networkById(network).takes}
        risks={["Sends can't be undone. If the address is wrong, nobody can get it back.", `If they don't use ${network}, they may not see it arrive.`]}
      >
        <ReviewRow label="To" value={name} note={<span className="font-mono break-all">{to.address}</span>} />
      </ReviewDetails>
      {quote.bridges > 0 && (
        <details className="group rounded-card border border-border">
          <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between px-4 text-sm font-medium [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <BridgeIcon size={16} className="text-muted" />
              How it gets there <span className="font-normal text-muted">· {quote.steps.length} steps</span>
            </span>
            <ChevronRightIcon size={16} className="text-muted transition-transform group-open:rotate-90" />
          </summary>
          <ol className="space-y-3 px-4 pb-4 text-sm">
            {quote.steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-raised text-xs font-semibold text-secondary">{i + 1}</span>
                <span className="pt-1 text-secondary">{stepText(s, m, name)}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </FlowPage>
  );
}
