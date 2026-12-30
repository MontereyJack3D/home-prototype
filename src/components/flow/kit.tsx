"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, type ReactNode } from "react";
import type { Token } from "@/data/mock";
import { usePortfolio, useSpendable, type Portfolio } from "@/lib/balanceService";
import { blockedReason } from "@/lib/condition";
import type { FeePlan } from "@/lib/fees";
import { formatUsd, smallUsd } from "@/lib/format";
import type { TxDraft } from "@/lib/ledger";
import { formatTokenQty, marketBySymbol, type MarketInfo } from "@/lib/market";
import { useAppStore } from "@/lib/store";
import { HIDDEN } from "@/components/BalanceBlock";
import { BottomSheet } from "@/components/BottomSheet";
import { ConditionBanner, LoadError } from "@/components/ConditionNotice";
import { AlertTriangleIcon, CheckIcon, ChevronDownIcon, CloseIcon, SearchIcon } from "@/components/icons";
import { ReviewCard, ReviewRow } from "@/components/onboarding/parts";
import { TokenAvatar } from "@/components/TokenRow";
import { BackHeader } from "@/components/ui/BackHeader";
import { SkeletonRow } from "@/components/ui/Skeleton";

/** Shared parts for every flow that spends: choose, review, pending, receipt. */

// ---------- Frame ----------

/**
 * Starts its children over each time the person leaves. Next keeps recent
 * screens alive in the background, and a half-finished send should not be
 * waiting there next time.
 */
export function Fresh({ children }: { children: ReactNode }) {
  const [round, setRound] = useState(0);
  useEffect(() => () => setRound((n) => n + 1), []);
  return <div key={round} className="contents">{children}</div>;
}

/** Loading, failed to load, and the banner for everything else that can go wrong. */
export function Gate({ what, children }: { what: string; children: (data: Portfolio, spend: Portfolio) => ReactNode }) {
  const condition = useAppStore((s) => s.condition);
  const { data } = usePortfolio();
  const spend = useSpendable();
  if (condition === "error") return <LoadError what={what} showReceive />;
  if (!data || !spend || condition === "loading")
    return (
      <section aria-busy="true" aria-label="Loading" className="space-y-2">
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </section>
    );
  return (
    <>
      <ConditionBanner />
      {children(data, spend)}
    </>
  );
}

/** For flows that draw their own page: the page with a skeleton or an error until balances are ready. */
export function FlowGate({ title, what, children }: { title: string; what: string; children: (spend: Portfolio, data: Portfolio) => ReactNode }) {
  const blocked = useAppStore((s) => s.condition === "error" || s.condition === "loading");
  const { data } = usePortfolio();
  const spend = useSpendable();
  if (blocked || !data || !spend)
    return (
      <FlowPage title={title}>
        <Gate what={what}>{() => null}</Gate>
      </FlowPage>
    );
  return <>{children(spend, data)}</>;
}

/** A page in a flow: back button, content, and room for a sticky button. */
export function FlowPage({ title, subtitle, onBack, footer, children }: { title: string; subtitle?: string; onBack?: () => void; footer?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <BackHeader title={title} subtitle={subtitle} center onBack={onBack} />
      <main className="flex flex-1 flex-col gap-5 px-4 pb-6">{children}</main>
      {footer && <Footer>{footer}</Footer>}
    </div>
  );
}

export function Footer({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 z-10 border-t border-border bg-bg px-4 pt-3 pb-[max(env(safe-area-inset-bottom),12px)]">{children}</div>;
}

// ---------- Buttons ----------

export const primaryCls =
  "flex min-h-[52px] w-full items-center justify-center rounded-pill bg-accent px-4 text-center font-semibold text-bg hover:brightness-110 disabled:bg-raised disabled:text-secondary disabled:hover:brightness-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
export const secondaryCls =
  "flex min-h-[48px] w-full items-center justify-center rounded-pill border border-border px-4 text-center font-medium hover:bg-raised disabled:text-muted disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-accent";

/** Something in the way. With a fix, the button does the fix instead of sitting there dead. */
export type Problem = { text: string; fix?: { label: string; run: () => void } };

export function MainButton({ children, onClick, networks, problem }: { children: ReactNode; onClick: () => void; networks?: string[]; problem?: Problem | null }) {
  const blocked = useAppStore((s) => blockedReason(s.condition, networks));
  if (blocked)
    return (
      <button type="button" disabled className={primaryCls}>
        {blocked}
      </button>
    );
  if (problem)
    return (
      <>
        <p role="status" className="mb-2 text-center text-sm text-warning">
          {problem.text}
        </p>
        {problem.fix && (
          <button type="button" onClick={problem.fix.run} className={primaryCls}>
            {problem.fix.label}
          </button>
        )}
      </>
    );
  return (
    <button type="button" onClick={onClick} className={primaryCls}>
      {children}
    </button>
  );
}

/** Confirm: start it, then show the pending screen that turns into the receipt. */
export function useConfirm() {
  const router = useRouter();
  const startTx = useAppStore((s) => s.startTx);
  return (draft: TxDraft) => router.replace(`/receipt?id=${startTx(draft)}`);
}

export const useMoney = () => {
  const privacy = useAppStore((s) => s.privacyMode);
  return (n: number) => (privacy ? HIDDEN : formatUsd(n));
};

// ---------- Review ----------

export type Side = { value: string; note?: string };

/** The same five answers every time: what leaves, what arrives, the fee, how long, what could go wrong. */
export function ReviewDetails({
  leaves,
  arrives,
  leavesLabel = "You give",
  arrivesLabel = "You get about",
  feeUsd,
  feeNote,
  fee,
  onFee,
  takes,
  risks,
  children,
}: {
  leaves: Side;
  arrives: Side;
  leavesLabel?: string;
  arrivesLabel?: string;
  feeUsd: number;
  feeNote?: string;
  /** Who pays the network fee. Adds the line that explains it and the Change link. */
  fee?: FeePlan;
  onFee?: (symbol: string) => void;
  takes: string;
  risks: string[];
  /** Extra rows. */
  children?: ReactNode;
}) {
  const stale = useAppStore((s) => s.condition === "stale");
  return (
    <>
      <ReviewCard>
        <ReviewRow label={leavesLabel} value={leaves.value} note={leaves.note} />
        <ReviewRow label={arrivesLabel} value={arrives.value} note={arrives.note} emphasis />
        {children}
        <ReviewRow label="Total fee" value={feeUsd > 0 ? formatUsd(feeUsd) : "No fee"} note={feeNote} />
        {fee && onFee && <FeePayer fee={fee} onChange={onFee} />}
        <ReviewRow label="Takes" value={takes} />
        {stale && <ReviewRow label="Price" value="Checked just now" note="Prices elsewhere in the app are delayed. This one is fresh." />}
      </ReviewCard>
      <Risks items={risks} />
    </>
  );
}

export function Risks({ items }: { items: string[] }) {
  return (
    <section aria-label="What could go wrong" className="rounded-card border border-border px-4 py-3">
      <h2 className="text-sm font-medium">What could go wrong</h2>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-secondary marker:text-muted">
        {items.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </section>
  );
}

export function Warning({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-3 rounded-card border border-warning/40 bg-warning/10 p-3 text-sm">
      <AlertTriangleIcon size={18} className="mt-0.5 shrink-0 text-warning" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

function FeePayer({ fee, onChange }: { fee: FeePlan; onChange: (symbol: string) => void }) {
  const [open, setOpen] = useState(false);
  if (!fee.pay) return null;
  const pick = (symbol: string) => {
    onChange(symbol);
    setOpen(false);
  };
  return (
    <div className="py-3">
      <div className="flex items-center justify-between gap-4">
        <dt className="text-muted">Network fee paid from</dt>
        <dd className="flex items-center gap-1 font-medium">
          {fee.pay.ticker}
          {fee.options.length > 1 && (
            <button type="button" onClick={() => setOpen(true)} aria-label="Change the token that pays the fee" className="-my-3 -mr-2 min-h-[44px] px-2 text-accent focus-visible:outline-2 focus-visible:outline-accent">
              Change
            </button>
          )}
        </dd>
      </div>
      <p className="mt-1 text-xs text-muted">{fee.why.replace(" came from", " comes from").replace(" had none", " have none").replace(" didn't have", " don't have").replace("we took", "we take").replace("You chose", "You choose")}</p>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Pay the network fee from" inPhoneFrame>
        <ul className="-mx-2 pb-2">
          {fee.options.map((o) => (
            <li key={o.symbol}>
              <button type="button" onClick={() => pick(o.symbol)} aria-pressed={o.symbol === fee.pay!.symbol} className="flex min-h-[60px] w-full items-center gap-3 rounded-card px-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
                <TokenAvatar symbol={o.symbol} ticker={o.ticker} size={36} />
                <span className="flex-1">
                  <span className="block font-medium">{o.ticker}</span>
                  <span className="block text-sm text-muted">{o.label}</span>
                </span>
                <span className="text-sm">{smallUsd(fee.usd)}</span>
                <span className="flex w-5 justify-center text-accent">{o.symbol === fee.pay!.symbol && <CheckIcon size={18} strokeWidth={2.25} />}</span>
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </div>
  );
}

// ---------- Choosing ----------

export type PickItem = { symbol: string; ticker: string; name: string; valueUsd?: number; hint?: string };

export const heldItem = (t: Token): PickItem => ({ symbol: t.symbol, ticker: t.ticker, name: t.name, valueUsd: t.valueUsd });
export const marketItem = (m: MarketInfo): PickItem => ({ symbol: m.symbol, ticker: m.ticker, name: m.name });

/** Token picker: what I own first, then the rest. */
export function TokenSheet({ open, onClose, title, owned, others = [], onPick, note }: { open: boolean; onClose: () => void; title: string; owned: PickItem[]; others?: PickItem[]; onPick: (symbol: string) => void; note?: string }) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title} inPhoneFrame>
      <TokenChooser owned={owned} others={others} note={note} onPick={onPick} />
    </BottomSheet>
  );
}

export function TokenChooser({ owned, others = [], onPick, note }: { owned: PickItem[]; others?: PickItem[]; onPick: (symbol: string) => void; note?: string }) {
  const [q, setQ] = useState("");
  const money = useMoney();
  const has = (i: PickItem) => `${i.name} ${i.ticker}`.toLowerCase().includes(q.trim().toLowerCase());
  const a = owned.filter(has);
  const b = others.filter((o) => !owned.some((x) => x.symbol === o.symbol) && has(o));
  const row = (i: PickItem) => (
    <li key={i.symbol}>
      <button type="button" onClick={() => onPick(i.symbol)} className="flex min-h-[60px] w-full items-center gap-3 rounded-card px-2 py-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
        <TokenAvatar symbol={i.symbol} ticker={i.ticker} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{i.name}</span>
          <span className="block truncate text-sm text-muted">{i.hint ?? i.ticker}</span>
        </span>
        {i.valueUsd !== undefined && <span className="font-display">{money(i.valueUsd)}</span>}
      </button>
    </li>
  );
  return (
    <div className="flex flex-col gap-3 pb-2">
      <SearchField value={q} onChange={setQ} label="Search tokens" placeholder="Search by name or symbol" />
      {note && <p className="text-sm text-muted">{note}</p>}
      {a.length > 0 && (
        <section aria-label="You have">
          {b.length > 0 && <h3 className="text-sm font-medium text-secondary">You have</h3>}
          <ul className="-mx-2">{a.map(row)}</ul>
        </section>
      )}
      {b.length > 0 && (
        <section aria-label="Other tokens">
          {a.length > 0 && <h3 className="text-sm font-medium text-secondary">Other tokens</h3>}
          <ul className="-mx-2">{b.map(row)}</ul>
        </section>
      )}
      {a.length + b.length === 0 && <p className="py-6 text-center text-sm text-secondary">No token matches &ldquo;{q}&rdquo;.</p>}
    </div>
  );
}

export function SearchField({ value, onChange, label, placeholder, autoFocusInSheet }: { value: string; onChange: (v: string) => void; label: string; placeholder: string; autoFocusInSheet?: boolean }) {
  return (
    <label className="flex min-h-[48px] items-center gap-2 rounded-pill border border-border bg-raised px-4 focus-within:border-accent">
      <SearchIcon size={18} className="shrink-0 text-muted" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
        data-sheet-focus={autoFocusInSheet || undefined}
        className="w-full min-w-0 bg-transparent text-fg placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="-mr-3 flex h-[44px] w-[44px] shrink-0 items-center justify-center text-muted hover:text-fg">
          <CloseIcon size={16} />
        </button>
      )}
    </label>
  );
}

/** Amount box with the token on the right. */
export function AmountBox({ label, value, onChange, token, onToken, below, readOnly, invalid }: { label: string; value: string; onChange?: (v: string) => void; token: { symbol: string; ticker: string }; onToken?: () => void; below?: ReactNode; readOnly?: boolean; invalid?: boolean }) {
  const id = useId();
  const chip = (
    <>
      <TokenAvatar symbol={token.symbol} ticker={token.ticker} size={28} />
      <span className="font-semibold">{token.ticker}</span>
    </>
  );
  return (
    <div className={`rounded-card border bg-surface p-4 focus-within:border-accent ${invalid ? "border-warning/60" : "border-border"}`}>
      <label htmlFor={id} className="text-sm text-muted">
        {label}
      </label>
      <div className="mt-1 flex items-center gap-2">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          readOnly={readOnly}
          value={value}
          onChange={(e) => onChange?.(cleanAmount(e.target.value))}
          placeholder="0"
          className="w-full min-w-0 bg-transparent font-display text-3xl font-semibold text-fg placeholder:text-muted focus:outline-none"
        />
        {onToken ? (
          <button type="button" onClick={onToken} aria-label={`${label}: ${token.ticker}. Change token`} className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-pill bg-raised py-1 pl-2 pr-3 hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent">
            {chip}
            <ChevronDownIcon size={16} className="text-muted" />
          </button>
        ) : (
          <span className="flex min-h-[44px] shrink-0 items-center gap-2 rounded-pill bg-raised py-1 pl-2 pr-3">{chip}</span>
        )}
      </div>
      {below && <div className="mt-1 text-sm text-muted">{below}</div>}
    </div>
  );
}

/** Digits and one decimal point. */
export function cleanAmount(v: string) {
  const s = v.replace(/[^0-9.]/g, "");
  const i = s.indexOf(".");
  return i < 0 ? s.slice(0, 12) : (s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, "")).slice(0, 16);
}

/** Share-of-balance buttons. */
export function QuickShares({ onPick }: { onPick: (share: number) => void }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {([0.25, 0.5, 1] as const).map((s) => (
        <button key={s} type="button" onClick={() => onPick(s)} className="min-h-[44px] rounded-pill border border-border text-sm font-medium text-secondary hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
          {s === 1 ? "Max" : `${s * 100}%`}
        </button>
      ))}
    </div>
  );
}

export function RadioPills<T extends string>({ legend, options, value, onChange }: { legend: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-secondary">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.id} className={`flex min-h-[44px] cursor-pointer items-center rounded-pill border px-4 text-sm font-medium focus-within:outline-2 focus-within:outline-accent ${value === o.id ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"}`}>
            <input type="radio" name={legend} checked={value === o.id} onChange={() => onChange(o.id)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Nothing here to work with. Says so, and offers the way forward. */
export function EmptyState({ title, body, action }: { title: string; body: string; action?: { label: string; href: string } }) {
  return (
    <section className="rounded-card border border-border bg-surface p-6 text-center">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-secondary">{body}</p>
      {action && (
        <Link href={action.href} className={`mt-4 ${primaryCls}`}>
          {action.label}
        </Link>
      )}
    </section>
  );
}

/** No tokens in this account. If there are digital dollars in Money, start from those instead. */
export function NothingYet({ spend, title, body }: { spend: Portfolio; title: string; body: string }) {
  return spend.money.balanceUsd > 0 ? (
    <EmptyState title={title} body="Your digital dollars are in your Money account. Move some to your wallet to use them here." action={{ label: "Move out of Money", href: "/money/out" }} />
  ) : (
    <EmptyState title={title} body={body} action={{ label: "Add funds", href: "/buy" }} />
  );
}

export const qtyText = (symbol: string, qty: number) => formatTokenQty(qty, marketBySymbol(symbol)!);
