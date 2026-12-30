"use client";

import Link from "next/link";
import { useState } from "react";
import { checkName, MAX_NAME, nextAccountName, sampleAddress } from "@/lib/accountNames";
import type { AccountSummary, Portfolio } from "@/lib/balanceService";
import { formatUsd } from "@/lib/format";
import { shortAddress } from "@/lib/market";
import { useAppStore } from "@/lib/store";
import { HIDDEN } from "@/components/BalanceBlock";
import { BottomSheet } from "@/components/BottomSheet";
import { primaryCls, SearchField, secondaryCls } from "@/components/flow/kit";
import { ArrowLeftIcon, CheckIcon, ChevronRightIcon, DownloadIcon, InfoIcon, PencilIcon, PlusIcon, SavingsIcon } from "@/components/icons";
import { Skeleton } from "@/components/ui/Skeleton";

/** Show a way to search once the list is longer than this. */
const SEARCH_OVER = 5;
/** Clearly not a real phrase, on purpose. */
const FAKE_PHRASE = Array.from({ length: 12 }, (_, i) => `sample-${i + 1}`);

type View = { id: "list" } | { id: "create" } | { id: "import" } | { id: "rename"; account: AccountSummary };
const LIST: View = { id: "list" };

/** Every account, one true total, and the way to add, import or rename one. */
export function AccountSheet({ open, onClose, data }: { open: boolean; onClose: () => void; data: Portfolio | null }) {
  const [view, setView] = useState<View>(LIST);
  const close = () => {
    setView(LIST);
    onClose();
  };
  const title = { list: "Accounts", create: "New account", import: "Import an account", rename: "Rename account" }[view.id];
  const back = () => setView(LIST);
  return (
    <BottomSheet open={open} onClose={close} title={title} inPhoneFrame>
      {view.id === "list" ? (
        <AccountList data={data} onDone={close} onView={setView} />
      ) : (
        <>
          <button type="button" onClick={back} className="-ml-2 flex min-h-[44px] items-center gap-1 rounded-pill px-2 text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
            <ArrowLeftIcon size={16} />
            All accounts
          </button>
          {data && view.id === "rename" && <Rename account={view.account} accounts={data.accounts} onDone={back} />}
          {data && view.id !== "rename" && <AddAccount key={view.id} how={view.id === "create" ? "created" : "imported"} accounts={data.accounts} onDone={close} />}
        </>
      )}
    </BottomSheet>
  );
}

const Dot = ({ id }: { id: string }) => {
  const look = { main: "from-accent to-gain", savings: "from-gain to-warning", third: "from-warning to-loss" }[id] ?? "from-secondary to-accent";
  return <span aria-hidden className={`h-9 w-9 shrink-0 rounded-full bg-gradient-to-br ${look}`} />;
};

function AccountList({ data, onDone, onView }: { data: Portfolio | null; onDone: () => void; onView: (v: View) => void }) {
  const privacy = useAppStore((s) => s.privacyMode);
  const condition = useAppStore((s) => s.condition);
  const patch = useAppStore((s) => s.patch);
  const [q, setQ] = useState("");
  const loading = !data || condition === "loading";
  const amount = (n: number) => (loading ? <Skeleton className="h-4 w-16" /> : condition === "error" ? "Not available" : privacy ? HIDDEN : formatUsd(n));

  if (!data) return <Skeleton className="mb-4 h-40 w-full" />;
  const find = q.trim().toLowerCase();
  const shown = data.accounts.filter((a) => `${a.name} ${a.address}`.toLowerCase().includes(find));

  return (
    <div className="space-y-4 pb-2">
      <section aria-label="Everything you have" className="rounded-card border border-border bg-raised px-4 py-1">
        <div className="flex min-h-[56px] items-center justify-between gap-3">
          <span>
            <span className="block font-medium">All accounts</span>
            <span className="block text-sm text-muted">
              {data.accounts.length} {data.accounts.length === 1 ? "account" : "accounts"} plus Money
            </span>
          </span>
          <span className="font-display text-lg font-semibold">{amount(data.allUsd)}</span>
        </div>
        <Link href="/money" onClick={onDone} className="flex min-h-[52px] items-center gap-3 border-t border-border py-2 focus-visible:outline-2 focus-visible:outline-accent">
          <SavingsIcon size={20} className="text-secondary" />
          <span className="flex-1">
            <span className="block font-medium">Money account</span>
            <span className="block text-sm text-muted">Shared by all of them, counted once</span>
          </span>
          <span className="font-display">{amount(data.money.balanceUsd)}</span>
          <ChevronRightIcon size={16} className="text-muted" />
        </Link>
      </section>
      {condition === "error" && <p className="text-sm text-secondary">We can&apos;t load balances right now. Your assets are safe, and you can still switch accounts.</p>}

      {data.accounts.length > SEARCH_OVER && <SearchField value={q} onChange={setQ} label="Find an account" placeholder="Name or address" />}
      <ul aria-label="Accounts" className="space-y-2">
        {shown.map((a) => (
          <li key={a.id} className={`flex items-center rounded-card border ${a.current ? "border-accent bg-raised" : "border-border"}`}>
            <button
              type="button"
              aria-current={a.current || undefined}
              onClick={() => {
                patch({ accountId: a.id });
                onDone();
              }}
              className="flex min-h-[64px] min-w-0 flex-1 items-center gap-3 rounded-card py-2 pl-3 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
            >
              <Dot id={a.id} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 font-medium">
                  <span className="truncate">{a.name}</span>
                  {a.current && <CheckIcon size={16} strokeWidth={2.25} className="shrink-0 text-accent" aria-label="Current account" />}
                </span>
                <span className="block font-mono text-xs text-muted">{shortAddress(a.address)}</span>
              </span>
              <span className="shrink-0 font-display">{amount(a.totalUsd)}</span>
            </button>
            <button type="button" onClick={() => onView({ id: "rename", account: a })} aria-label={`Rename ${a.name}`} className="flex h-[48px] w-[44px] shrink-0 items-center justify-center rounded-full text-secondary hover:text-fg focus-visible:outline-2 focus-visible:outline-accent">
              <PencilIcon size={16} />
            </button>
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="py-2 text-center text-sm text-secondary">No account matches &ldquo;{q}&rdquo;.</p>}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onView({ id: "create" })} className={`${secondaryCls} gap-2`}>
          <PlusIcon size={18} />
          Create
        </button>
        <button type="button" onClick={() => onView({ id: "import" })} className={`${secondaryCls} gap-2`}>
          <DownloadIcon size={18} />
          Import
        </button>
      </div>
    </div>
  );
}

function NameField({ value, onChange, problem }: { value: string; onChange: (v: string) => void; problem: ReturnType<typeof checkName> }) {
  return (
    <div>
      <label htmlFor="account-name" className="text-sm font-medium text-secondary">
        Name
      </label>
      <input
        id="account-name"
        value={value}
        maxLength={MAX_NAME}
        autoComplete="off"
        aria-invalid={!!problem}
        aria-describedby="account-name-help"
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 min-h-[52px] w-full rounded-card border border-border bg-raised px-3 text-fg focus:border-accent focus:outline-none"
      />
      <div id="account-name-help" role="status">
        {problem && (
          <p className="mt-2 text-sm text-warning">
            {problem.text}{" "}
            <button type="button" onClick={() => onChange(problem.suggest)} className="min-h-[44px] font-medium text-accent underline focus-visible:outline-2 focus-visible:outline-accent">
              Use {problem.suggest}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

function Rename({ account, accounts, onDone }: { account: AccountSummary; accounts: AccountSummary[]; onDone: () => void }) {
  const patch = useAppStore((s) => s.patch);
  const [name, setName] = useState(account.name);
  const problem = checkName(name, accounts.filter((a) => a.id !== account.id).map((a) => a.name));
  return (
    <form
      className="space-y-4 pb-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (problem) return;
        patch((p) => ({ accountNames: { ...p.accountNames, [account.id]: name.trim() } }));
        onDone();
      }}
    >
      <NameField value={name} onChange={setName} problem={problem} />
      <p className="text-sm text-muted">Only you see this name. The address stays the same.</p>
      {!problem && (
        <button type="submit" className={primaryCls}>
          Save name
        </button>
      )}
    </form>
  );
}

function AddAccount({ how, accounts, onDone }: { how: "created" | "imported"; accounts: AccountSummary[]; onDone: () => void }) {
  const patch = useAppStore((s) => s.patch);
  const taken = accounts.map((a) => a.name);
  const [name, setName] = useState(() => (how === "created" ? nextAccountName(taken) : taken.includes("Imported") ? `Imported ${taken.length}` : "Imported"));
  const [filled, setFilled] = useState(how === "created");
  const problem = checkName(name, taken);
  const add = () => {
    const id = `x-${crypto.randomUUID()}`;
    patch((p) => ({ extraAccounts: [...p.extraAccounts, { id, name: name.trim(), address: sampleAddress(), how }], accountId: id }));
    onDone();
  };
  return (
    <form
      className="space-y-4 pb-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!problem && filled) add();
      }}
    >
      {how === "created" ? (
        <p className="text-sm text-secondary">A separate balance and address in the same wallet. The recovery phrase you already backed up covers it too.</p>
      ) : (
        <>
          <p className="flex gap-3 rounded-card border border-warning/40 bg-warning/10 p-3 text-sm">
            <InfoIcon size={18} className="mt-0.5 shrink-0 text-warning" />
            <span>This is a demo, so you can&apos;t type a phrase here. The words below are made up. Never share a real recovery phrase with anyone.</span>
          </p>
          <ol aria-label="Made-up recovery phrase" className="grid grid-cols-3 gap-2 text-sm">
            {FAKE_PHRASE.map((w, i) => (
              <li key={w} className="flex min-h-[36px] items-center gap-1 rounded-lg bg-raised px-2 text-secondary">
                <span className="text-xs text-muted">{i + 1}</span>
                {filled ? w : ""}
              </li>
            ))}
          </ol>
        </>
      )}
      {filled ? (
        <>
          <NameField value={name} onChange={setName} problem={problem} />
          {!problem && (
            <button type="submit" className={primaryCls}>
              {how === "created" ? "Create account" : "Import account"}
            </button>
          )}
        </>
      ) : (
        <button type="button" onClick={() => setFilled(true)} className={primaryCls}>
          Fill in the made-up words
        </button>
      )}
    </form>
  );
}
