"use client";

import Link from "next/link";
import { useState } from "react";
import { MONEY, type CardState } from "@/data/accounts";
import type { Portfolio } from "@/lib/balanceService";
import { shortUsd } from "@/lib/format";
import { useAppStore, usePersona } from "@/lib/store";
import { FlowPage, Gate, MainButton, RadioPills, useMoney } from "@/components/flow/kit";
import { CardIcon } from "@/components/icons";
import { ChoiceGroup } from "@/components/onboarding/parts";
import { SwitchRow } from "@/components/ui/Switch";

const LIMITS = [100, 250, 500, 1000];
const NEW_CARD: CardState = { frozen: false, limitUsd: 250, spendFrom: "money", last4: "0000" };

export function CardScreen() {
  const card = usePersona((p) => p.card);
  return card ? (
    <FlowPage title="Card">
      <Gate what="your card">{(data) => <Manage card={card} data={data} />}</Gate>
    </FlowPage>
  ) : (
    <GetCard />
  );
}

function Preview({ card }: { card: CardState | null }) {
  return (
    <div role="img" aria-label={card ? `Virtual card ending ${card.last4}${card.frozen ? ", frozen" : ""}` : "What the card looks like"} className={`relative flex aspect-[1.6] flex-col justify-between overflow-hidden rounded-card bg-gradient-to-br from-[#33406b] to-[#1c4a3a] p-5 ${card?.frozen ? "opacity-60 grayscale" : ""}`}>
      <span className="flex items-center justify-between">
        <span className="font-display font-semibold">Money card</span>
        <CardIcon size={22} />
      </span>
      <span className="flex items-end justify-between">
        <span className="font-mono text-lg tracking-widest">•••• {card?.last4 ?? "••••"}</span>
        <span className="text-sm">{card?.frozen ? "Frozen" : "Sample card"}</span>
      </span>
    </div>
  );
}

/** One plain page. Nothing is charged, so this page is also the review. */
function GetCard() {
  const patch = useAppStore((s) => s.patch);
  const record = useAppStore((s) => s.record);
  const get = () => {
    patch({ card: NEW_CARD });
    record({
      effects: [],
      tx: { kind: "money", title: "Got a virtual card", detail: "Spends from Money", amountUsd: 0, direction: "move", feeUsd: 0, why: "The card is free. It spends from your Money account, up to the limit you set.", next: { label: "Open card", href: "/money/card" } },
    });
  };
  return (
    <FlowPage title="Get a card" footer={<MainButton onClick={get}>Get the free card</MainButton>}>
      <Gate what="your card">
        {() => (
          <>
            <Preview card={null} />
            <div>
              <h2 className="font-display text-xl font-semibold">Spend your digital dollars anywhere cards work</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-secondary marker:text-muted">
                <li>It is a virtual card, ready right away. No cost to get or keep.</li>
                <li>You pick what it spends from, and a daily limit. It starts at $250.</li>
                <li>What you spend stops earning.</li>
                <li>You can freeze it in one tap.</li>
              </ul>
            </div>
            <p className="text-sm text-muted">It spends only what you have. There is no credit and nothing to pay back. Some shops may not take it.</p>
          </>
        )}
      </Gate>
    </FlowPage>
  );
}

function Manage({ card, data }: { card: CardState; data: Portfolio }) {
  const patch = useAppStore((s) => s.patch);
  const offline = useAppStore((s) => s.condition === "offline");
  const purchases = MONEY[data.userState].purchases;
  const money = useMoney();
  const [said, setSaid] = useState("");
  const set = (c: Partial<CardState>, note: string) => {
    patch({ card: { ...card, ...c } });
    setSaid(note);
  };
  const usdc = data.tokens.find((t) => t.symbol === "usdc")?.valueUsd ?? 0;
  const from = card.spendFrom === "money" ? data.money.balanceUsd : usdc;
  return (
    <>
      <Preview card={card} />
      <p role="status" className={said ? "-mt-2 text-center text-sm text-secondary" : "sr-only"}>
        {said}
      </p>
      {offline && <p className="text-sm text-secondary">You&apos;re offline, so card settings can&apos;t be changed. The card itself keeps working.</p>}
      <fieldset disabled={offline} className={`flex flex-col gap-5 ${offline ? "opacity-60" : ""}`}>
        <legend className="sr-only">Card settings</legend>
        <div className="rounded-card border border-border bg-surface">
          <SwitchRow label="Freeze card" hint={card.frozen ? "Every payment is turned down" : "Stops every payment until you unfreeze it"} on={card.frozen} disabled={offline} onChange={(frozen) => set({ frozen }, frozen ? "Frozen. Nobody can pay with it." : "Unfrozen. Ready to use.")} />
        </div>
        <RadioPills legend="Most it can spend in a day" options={LIMITS.map((l) => ({ id: String(l), label: shortUsd(l) }))} value={String(card.limitUsd)} onChange={(v) => set({ limitUsd: Number(v) }, `Daily limit is now ${shortUsd(Number(v))}.`)} />
        <ChoiceGroup
          legend="Spends from"
          name="spend-from"
          layout="card"
          options={[
            { value: "money", label: "Money account", hint: `${money(data.money.balanceUsd)} · Earns until you spend it` },
            { value: "usdc", label: `USDC in ${data.accountName}`, hint: money(usdc) },
          ]}
          value={card.spendFrom}
          onChange={(spendFrom) => set({ spendFrom }, spendFrom === "money" ? "Now spends from Money." : "Now spends from USDC.")}
        />
      </fieldset>
      {from < 1 && (
        <p className="text-sm text-warning">
          There is almost nothing here to spend, so payments would be turned down.{" "}
          <Link href="/money/add" className="inline-flex min-h-[44px] items-center font-medium text-accent underline">
            Add to Money
          </Link>
        </p>
      )}
      <section aria-labelledby="buys-h">
        <h2 id="buys-h" className="font-display text-lg font-semibold">
          Recent purchases
        </h2>
        {purchases.length ? (
          <ul className="mt-1 divide-y divide-border">
            {purchases.map((p) => (
              <li key={p.id} className="flex min-h-[56px] items-center justify-between gap-3">
                <span>
                  <span className="block font-medium">{p.shop}</span>
                  <span className="block text-sm text-muted">{p.when}</span>
                </span>
                <span className="font-display">{money(p.usd)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-secondary">None yet. Your purchases show here within a few seconds.</p>
        )}
      </section>
    </>
  );
}
