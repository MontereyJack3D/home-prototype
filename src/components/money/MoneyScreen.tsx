"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { usePortfolio, type Portfolio } from "@/lib/balanceService";
import { inCurrency, formatUsd, shortUsd } from "@/lib/format";
import { useAppStore, usePersona } from "@/lib/store";
import { HIDDEN } from "@/components/BalanceBlock";
import { ConditionBanner, LoadError } from "@/components/ConditionNotice";
import { CardIcon, PlusIcon, SendIcon, type IconComponent } from "@/components/icons";
import { primaryCls } from "@/components/flow/kit";
import { Skeleton } from "@/components/ui/Skeleton";

/** The Money account: digital dollars that earn. Belongs to the person, not to one account. */
export function MoneyScreen() {
  const condition = useAppStore((s) => s.condition);
  const { data } = usePortfolio();
  if (condition === "error") return <Wrap><LoadError what="your Money account" /></Wrap>;
  if (!data || condition === "loading")
    return (
      <Wrap>
        <section aria-busy="true" aria-label="Loading" className="space-y-3">
          <Skeleton className="h-12 w-48" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-36 w-full" />
        </section>
      </Wrap>
    );
  const untouched = data.firstSession && data.money.balanceUsd === 0 && !data.transactions.some((t) => t.kind === "money");
  return (
    <Wrap>
      <ConditionBanner />
      {untouched ? <Intro data={data} /> : <Account data={data} />}
    </Wrap>
  );
}

const Wrap = ({ children }: { children: ReactNode }) => <main className="flex flex-col gap-6 px-4 pt-2 pb-8">{children}</main>;

function Intro({ data }: { data: Portfolio }) {
  return (
    <section className="rounded-card border border-border bg-surface p-5">
      <h2 className="font-display text-xl font-semibold">Dollars that earn a little</h2>
      <ul className="mt-3 space-y-3 text-secondary">
        <li>Hold digital dollars that aim to stay worth $1.</li>
        <li>They earn about {data.money.apyPct.toFixed(1)}% a year. This can change.</li>
        <li>Take them out any time.</li>
      </ul>
      <Link href={data.tokens.length ? "/money/add" : "/onboarding/save"} className={`mt-5 ${primaryCls}`}>
        Add to Money
      </Link>
    </section>
  );
}

const ACTIONS: { label: string; href: string; Icon: IconComponent; spends: boolean }[] = [
  { label: "Add", href: "/money/add", Icon: PlusIcon, spends: true },
  { label: "Move out", href: "/money/out", Icon: SendIcon, spends: true },
  { label: "Card", href: "/money/card", Icon: CardIcon, spends: false },
];

function Account({ data }: { data: Portfolio }) {
  const privacy = useAppStore((s) => s.privacyMode);
  const togglePrivacy = useAppStore((s) => s.togglePrivacy);
  const also = useAppStore((s) => s.settings.alsoShow);
  const offline = useAppStore((s) => s.condition === "offline");
  const hasCard = usePersona((p) => !!p.card);
  const { balanceUsd, apyPct, earnedMonthUsd, weeks } = data.money;
  const show = (n: number) => (privacy ? HIDDEN : formatUsd(n));
  return (
    <>
      <section aria-label="Money balance">
        <button type="button" onClick={togglePrivacy} aria-pressed={privacy} aria-label={privacy ? "Balance hidden. Show amounts" : `Money balance ${formatUsd(balanceUsd)}. Hide amounts`} className="rounded-card font-display text-5xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-accent">
          {show(balanceUsd)}
        </button>
        {also !== "none" && <p className="mt-1 text-sm text-secondary">{privacy ? HIDDEN : `About ${inCurrency(balanceUsd, also)}`}</p>}
        <p className="mt-1 text-sm">
          Earning about {apyPct.toFixed(1)}% a year today. <span className="text-muted">This can change.</span>
        </p>
      </section>

      <nav aria-label="Money actions" className="grid grid-cols-3 gap-2">
        {ACTIONS.map(({ label, href, Icon, spends }) => {
          const inner = (
            <>
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-raised">
                <Icon size={20} />
              </span>
              <span className="text-xs text-secondary">{label === "Card" && !hasCard ? "Get a card" : label}</span>
            </>
          );
          const cls = "flex min-h-[44px] flex-col items-center gap-2 rounded-card py-2";
          return offline && spends ? (
            <span key={label} aria-disabled className={`${cls} opacity-40`}>
              {inner}
            </span>
          ) : (
            <Link key={label} href={href} className={`${cls} hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent`}>
              {inner}
            </Link>
          );
        })}
      </nav>
      {offline && <p className="-mt-4 text-center text-sm text-muted">Add and Move out are paused until you&apos;re back online.</p>}

      <section aria-labelledby="earned-h" className="rounded-card border border-border bg-surface p-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="earned-h" className="font-medium">
            Earned this month
          </h2>
          <span className="font-display text-lg font-semibold text-gain">{privacy ? HIDDEN : earnedMonthUsd > 0 ? `+${formatUsd(earnedMonthUsd)}` : formatUsd(0)}</span>
        </div>
        {weeks.length > 0 ? <Weeks weeks={weeks} privacy={privacy} /> : <p className="mt-1 text-sm text-secondary">You just started. Earnings are added every day.</p>}
      </section>

      <section aria-labelledby="how-h" className="space-y-2">
        <h2 id="how-h" className="font-display text-lg font-semibold">
          Good to know
        </h2>
        <Fact title="Where the earnings come from">The company behind these dollars keeps cash and short-term government debt in reserve. That earns interest, and part of it is passed on to you.</Fact>
        <Fact title="What could go wrong">The rate can drop, even to zero. The dollars aim to stay worth $1, but they could fall below. If the issuer had trouble, taking them out could be slow.</Fact>
        <Fact title="This is not a bank account">Your balance is not a bank deposit, and no government scheme covers it if something fails.</Fact>
      </section>
    </>
  );
}

function Fact({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-card border border-border px-4 py-3">
      <h3 className="text-sm font-medium">{title}</h3>
      <p className="mt-1 text-sm text-secondary">{children}</p>
    </div>
  );
}

/** One bar a week, each with its own label, so nothing has to be read off an axis. */
function Weeks({ weeks, privacy }: { weeks: number[]; privacy: boolean }) {
  const top = Math.max(...weeks);
  const name = (i: number) => (i === weeks.length - 1 ? "This week" : `${weeks.length - 1 - i}w ago`);
  return (
    <ul aria-label="Earned each week" className="mt-4 grid grid-cols-4 gap-3">
      {weeks.map((w, i) => (
        <li key={i} className="text-center text-xs">
          <span className="block text-secondary">{privacy ? "••" : shortUsd(w)}</span>
          <span aria-hidden className="mt-1 flex h-16 items-end justify-center">
            <span className="w-8 rounded-t-md bg-gain" style={{ height: privacy ? "50%" : `${(w / top) * 100}%`, opacity: i === weeks.length - 1 ? 1 : 0.55 }} />
          </span>
          <span className="mt-1 block text-muted">{name(i)}</span>
        </li>
      ))}
    </ul>
  );
}
