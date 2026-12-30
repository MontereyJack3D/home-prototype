"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { Portfolio } from "@/lib/balanceService";
import { CASH_METHODS, cashArrival, type CashMethod } from "@/lib/cashOut";
import { formatUsd, smallUsd } from "@/lib/format";
import type { Effect } from "@/lib/ledger";
import { shortAddress } from "@/lib/market";
import { networkById } from "@/lib/networks";
import { checkRecipient, knownPeople } from "@/lib/recipients";
import { useAppStore, usePersona } from "@/lib/store";
import { ConditionBanner } from "@/components/ConditionNotice";
import { AmountBox, EmptyState, FlowGate, FlowPage, Fresh, MainButton, QuickShares, RadioPills, ReviewDetails, useConfirm, useMoney, Warning, type Problem } from "@/components/flow/kit";
import { CashMethodPicker } from "@/components/flow/CashMethodPicker";
import { ReviewRow, scrollPhoneToTop } from "@/components/onboarding/parts";
import { LookalikeWarning, To } from "@/components/token/SendFlow";

type Where = "wallet" | "bank" | "person";
const WHERE: { id: Where; label: string }[] = [
  { id: "wallet", label: "My wallet" },
  { id: "bank", label: "Bank or card" },
  { id: "person", label: "Someone else" },
];
const NETWORK = "Network A";
const round = (n: number) => Math.round(n * 100) / 100;

/** Move out of Money: to this wallet, to a bank or card, or to another person. */
export function MoneyOut() {
  const params = useSearchParams();
  return (
    <Fresh key={params.toString()}>
      <FlowGate title="Move out" what="your Money account">
        {(spend) =>
          spend.money.balanceUsd > 0 ? (
            <Out spend={spend} />
          ) : (
            <FlowPage title="Move out">
              <ConditionBanner />
              <EmptyState title="Nothing to move out" body="Your Money account is empty right now." action={{ label: "Add to Money", href: "/money/add" }} />
            </FlowPage>
          )
        }
      </FlowGate>
    </Fresh>
  );
}

function Out({ spend }: { spend: Portfolio }) {
  const params = useSearchParams();
  const confirm = useConfirm();
  const patch = useAppStore((s) => s.patch);
  const money = useMoney();
  const contacts = usePersona((p) => p.contacts);
  const recents = usePersona((p) => p.recents);
  const known = knownPeople(contacts, recents, spend.accounts.filter((a) => !a.current));
  const asked = params.get("where") as Where | null;
  const [where, setWhere] = useState<Where>(WHERE.some((w) => w.id === asked) ? asked! : "wallet");
  const [text, setText] = useState(params.get("amount") ?? "");
  const [method, setMethod] = useState<CashMethod>("bank");
  const [to, setTo] = useState(params.get("to") ?? "");
  const [checked, setChecked] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [now] = useState(() => Date.now());

  const all = spend.money.balanceUsd;
  const usd = parseFloat(text) || 0;
  const cash = CASH_METHODS.find((c) => c.id === method)!;
  const netFee = networkById(NETWORK).feeUsd;
  const feeUsd = where === "bank" ? round(usd * cash.rate) : netFee;
  const arrives = round(usd - feeUsd);
  const who = checkRecipient(to, known);

  const set = (n: number) => setText(String(Math.floor(n * 100 + 1e-6) / 100));
  const useAll = { label: `Use all of it: ${formatUsd(all)}`, run: () => set(all) };
  const problem: Problem | null =
    usd <= 0
      ? { text: "Enter how much to move.", fix: { label: "Use half", run: () => set(all / 2) } }
      : usd > all + 1e-9
        ? { text: `You have ${formatUsd(all)} in Money.`, fix: useAll }
        : arrives < 0.01
          ? { text: "The fee would take all of it.", fix: useAll }
          : where !== "person"
            ? null
            : !who.ok
              ? { text: who.why, fix: to ? { label: "Clear it", run: () => setTo("") } : { label: "Choose who gets it", run: () => document.getElementById("send-to")?.focus() } }
              : who.lookalike && !checked
                ? { text: "Check the warning about this address first.", fix: { label: "Use the address you know", run: () => setTo(who.lookalike!.address) } }
                : null;

  const name = who.ok ? (who.name ?? shortAddress(who.address)) : "";
  const place = { wallet: spend.accountName, bank: `your ${cash.short}`, person: name }[where];
  const got = where === "bank" ? formatUsd(arrives) : `${arrives.toFixed(2)} USDC`;
  const feeWhy = `${NETWORK} charges its fee in ETH. Money holds only dollars, so we took ${smallUsd(netFee)} from the amount.`;
  const networks = where === "bank" ? [] : [NETWORK];

  if (reviewing) {
    const move = () => {
      const account = where === "person" && who.ok ? who.accountId : undefined;
      const token: Effect[] = where === "wallet" || account ? [{ t: "token", symbol: "usdc", network: NETWORK, qty: arrives, account }] : [];
      if (where === "person" && who.ok && !account) patch((p) => ({ recents: [who.address, ...p.recents.filter((x) => x !== who.address)] }));
      confirm({
        label: `Moving ${formatUsd(usd)} out of Money`,
        effects: [{ t: "money", usd: -usd }, ...token],
        tx: {
          kind: where === "person" ? "send" : "money",
          title: where === "person" ? `Sent dollars to ${name}` : `Moved out of Money`,
          detail: `To ${place}`,
          amountUsd: usd,
          direction: where === "wallet" ? "move" : "out",
          symbol: "musd",
          gave: { label: `${formatUsd(usd)} from Money` },
          got: { label: got, network: where === "bank" ? undefined : NETWORK },
          feeUsd,
          networks,
          who: where === "person" && who.ok ? (who.name ?? who.address) : undefined,
          arrives: where === "bank" ? cashArrival(method, now) : undefined,
          why: where === "bank" ? (method === "bank" ? "Banks take a day or two to show it. That is the cheapest way out." : "Cards cost a little more because they are faster.") : feeWhy,
          retry: `/money/out?where=${where}&amount=${usd}${where === "person" ? `&to=${encodeURIComponent(to)}` : ""}`,
          next: where === "wallet" ? { label: "See USDC", href: "/token/usdc" } : { label: "Open Money", href: "/money" },
        },
      });
    };
    return (
      <FlowPage title="Review" onBack={() => setReviewing(false)} footer={<MainButton networks={networks} onClick={move}>Move {formatUsd(usd)}</MainButton>}>
        <ConditionBanner />
        <ReviewDetails
          leavesLabel="Leaves Money"
          leaves={{ value: formatUsd(usd), note: `${formatUsd(all - usd)} stays and keeps earning` }}
          arrivesLabel="Arrives"
          arrives={{ value: got, note: where === "bank" ? `In your ${cash.short}` : `On ${NETWORK}` }}
          feeUsd={feeUsd}
          feeNote={where === "bank" ? "Already taken off what arrives." : feeWhy.replace("we took", "we take")}
          takes={where === "bank" ? cash.takes : networkById(NETWORK).takes}
          risks={
            where === "person"
              ? ["Sends can't be undone. If the address is wrong, nobody can get it back.", "What you send stops earning for you."]
              : where === "bank"
                ? [`If your ${cash.short} turns it down, it comes back to Money.`, "What you move out stops earning."]
                : ["What you move out stops earning.", "USDC aims to stay worth $1, but it could fall below."]
          }
        >
          <ReviewRow label="To" value={place} note={where === "person" && who.ok ? <span className="font-mono break-all">{who.address}</span> : undefined} />
        </ReviewDetails>
      </FlowPage>
    );
  }

  return (
    <FlowPage
      title="Move out"
      footer={
        <MainButton
          networks={networks}
          problem={problem}
          onClick={() => {
            setReviewing(true);
            scrollPhoneToTop();
          }}
        >
          Review
        </MainButton>
      }
    >
      <ConditionBanner />
      <RadioPills legend="Where to" options={WHERE} value={where} onChange={setWhere} />
      <AmountBox label="Amount" value={text} onChange={setText} invalid={usd > all + 1e-9} token={{ symbol: "musd", ticker: "mUSD" }} below={`You have ${money(all)} in Money`} />
      <QuickShares onPick={(s) => set(all * s)} />
      {where === "bank" && <CashMethodPicker value={method} onChange={setMethod} />}
      {where === "wallet" && <p className="text-sm text-muted">Arrives in {spend.accountName} as USDC, ready to swap or send.</p>}
      {where === "person" && (
        <>
          <To
            value={to}
            onChange={(v) => {
              setTo(v);
              setChecked(false);
            }}
            known={known}
            who={who}
          />
          {who.ok && who.lookalike && <LookalikeWarning who={who} checked={checked} onChecked={setChecked} onUseKnown={() => setTo(who.lookalike!.address)} />}
          {who.ok && who.first && !who.lookalike && (
            <Warning>
              <strong>You haven&apos;t sent here before.</strong> Compare the whole address with the person it belongs to.
            </Warning>
          )}
        </>
      )}
    </FlowPage>
  );
}
