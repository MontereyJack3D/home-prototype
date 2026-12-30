"use client";

import Link from "next/link";
import { useState } from "react";
import type { Portfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";
import { HIDDEN } from "@/components/BalanceBlock";
import { TokenAvatar } from "@/components/TokenRow";
import {
  CheckIcon,
  ChevronRightIcon,
  CloseIcon,
  GlobeIcon,
  SavingsIcon,
  SendIcon,
  SwapIcon,
  TargetIcon,
  UsersIcon,
  WalletIcon,
  type IconComponent,
} from "@/components/icons";
import { ideasFor, MAX_PICKS, PICKS, ROOMS, STARTS, type IdeaKind, type Pick, type RoomId } from "@/data/explore";
import { useAppStore } from "@/lib/store";
import { scrollPhoneToTop } from "@/components/onboarding/parts";
import { card } from "./parts";

const IDEA_ICON: Record<IdeaKind, IconComponent> = {
  swap: SwapIcon,
  earn: SavingsIcon,
  vote: CheckIcon,
  send: SendIcon,
  predict: TargetIcon,
  spend: WalletIcon,
};

/**
 * The front page of Explore. Starts from what this person holds, adds up to
 * three picks that each say why they are here, then points to the four rooms and ends.
 */
export function ForYou({ data, withToken }: { data: Portfolio; withToken: string | null }) {
  const isNew = data.userState === "new";
  const all = isNew ? STARTS : PICKS[data.userState as "holder" | "trader"];
  const personal = useAppStore((s) => s.settings.personalize) || isNew;
  const [hidden, setHidden] = useState<string[]>([]);
  const picks = all.filter((p) => !hidden.includes(p.id)).slice(0, MAX_PICKS);

  return (
    <div className="flex flex-col gap-6">
      {!isNew && <UseWhatYouHave data={data} withToken={withToken} />}

      {!personal && (
        <p className="text-sm text-secondary">
          Picks are off.{" "}
          <Link href="/settings?see=home" className="font-medium text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent">
            Turn them on
          </Link>{" "}
          to see up to three that fit what you hold.
        </p>
      )}

      {personal && <section aria-labelledby="picks-h">
        <h2 id="picks-h" className="mb-2 font-display text-lg font-semibold">
          {isNew ? "Three ways to start" : "Picked for you"}
        </h2>
        <ul className="flex flex-col gap-2">
          {picks.map((p) => (
            <PickCard key={p.id} pick={p} onHide={isNew ? undefined : () => setHidden((h) => [...h, p.id])} />
          ))}
        </ul>
        {isNew && <p className="mt-4 text-center text-xs text-muted">Not ready? Look around first. Nothing here spends anything until you confirm.</p>}
      </section>}

      <LookAround />
    </div>
  );
}

const AROUND: { id: Exclude<RoomId, "foryou">; what: string; Icon: IconComponent }[] = [
  { id: "trade", what: "Tokens, real-world assets and perps", Icon: SwapIcon },
  { id: "predict", what: "Questions about sports, the economy and crypto", Icon: TargetIcon },
  { id: "follow", what: "Traders, with their wins and worst drops", Icon: UsersIcon },
  { id: "visit", what: "Sites to swap, lend, vote and collect", Icon: GlobeIcon },
];

/** The end of the page: one row for each room, and nothing after it. */
function LookAround() {
  return (
    <section aria-labelledby="around-h">
      <h2 id="around-h" className="mb-2 font-display text-lg font-semibold">
        Look around
      </h2>
      <ul className={`divide-y divide-border ${card}`}>
        {AROUND.map(({ id, what, Icon }) => (
          <li key={id}>
            <Link
              href={`/explore?room=${id}`}
              scroll={false}
              onClick={scrollPhoneToTop}
              className="flex min-h-[64px] items-center gap-3 rounded-card px-3 py-2 hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised text-accent">
                <Icon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{ROOMS.find((r) => r.id === id)!.label}</span>
                <span className="block text-sm text-secondary">{what}</span>
              </span>
              <ChevronRightIcon size={16} className="shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function UseWhatYouHave({ data, withToken }: { data: Portfolio; withToken: string | null }) {
  const privacy = useAppStore((s) => s.privacyMode);
  const held = data.tokens.filter((t) => !t.unverified && t.valueUsd >= 1).slice(0, 4);
  const [picked, setPicked] = useState<string | null>(null);
  const symbol = picked ?? (held.some((t) => t.symbol === withToken) ? withToken : held[0]?.symbol);
  const token = held.find((t) => t.symbol === symbol);
  if (!token) return null;

  return (
    <section aria-labelledby="use-h">
      <h2 id="use-h" className="font-display text-lg font-semibold">
        Use what you have
      </h2>
      <div role="radiogroup" aria-label="Your tokens" className="mt-2 grid grid-cols-4 gap-2">
        {held.map((t) => {
          const on = t.symbol === token.symbol;
          return (
            <button
              key={t.symbol}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${t.name}, ${privacy ? HIDDEN : formatUsd(t.valueUsd)}`}
              onClick={() => setPicked(t.symbol)}
              className={`flex min-h-[84px] flex-col items-center justify-center gap-1 rounded-card border focus-visible:outline-2 focus-visible:outline-accent ${
                on ? "border-accent bg-accent/10" : "border-border hover:bg-raised"
              }`}
            >
              <TokenAvatar symbol={t.symbol} ticker={t.ticker} size={32} />
              <span className="font-display text-xs text-secondary">{privacy ? HIDDEN : formatUsd(t.valueUsd)}</span>
            </button>
          );
        })}
      </div>

      <ul aria-label={`What you can do with ${token.name}`} className={`mt-2 divide-y divide-border ${card}`}>
        {ideasFor(token.symbol).map((i) => {
          const Icon = IDEA_ICON[i.kind];
          return (
            <li key={i.id}>
              <Link href={i.href} className="flex min-h-[72px] items-center gap-3 rounded-card px-3 py-3 hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-raised text-accent">
                  <Icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{i.title}</span>
                  <span className="block text-sm text-secondary">{i.body}</span>
                  <span className="block text-xs text-muted">{i.know}</span>
                </span>
                <ChevronRightIcon size={16} className="text-muted" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PickCard({ pick: p, onHide }: { pick: Pick; onHide?: () => void }) {
  const room = ROOMS.find((r) => r.id === p.room)!.label;
  return (
    <li className={`relative p-4 ${card}`}>
      <p className="pr-10 text-xs text-accent">
        {onHide ? `${room} · ${p.because}` : p.because}
      </p>
      <h3 className="mt-1 pr-8 font-display text-base font-semibold">{p.title}</h3>
      <div className="mt-1 flex items-center justify-between gap-3">
        <p className="text-sm text-secondary">{p.body}</p>
        <Link
          href={p.href}
          className="flex min-h-[44px] shrink-0 items-center rounded-pill bg-raised px-4 text-sm font-semibold text-fg hover:brightness-125 focus-visible:outline-2 focus-visible:outline-accent"
        >
          {p.cta}
        </Link>
      </div>
      {onHide && (
        <button
          type="button"
          onClick={onHide}
          aria-label={`Not interested in ${p.title}`}
          className="absolute right-1 top-1 flex h-[44px] w-[44px] items-center justify-center rounded-full text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
        >
          <CloseIcon size={16} />
        </button>
      )}
    </li>
  );
}
