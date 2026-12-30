"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { Contact } from "@/data/accounts";
import type { NoticeSetting, UserState } from "@/data/mock";
import { ACTIONS, actionById, MOBILE_ONLY, shortcutsFor, type ActionId } from "@/lib/actions";
import { usePortfolio } from "@/lib/balanceService";
import { inCurrency } from "@/lib/format";
import { NETWORKS } from "@/lib/networks";
import { checkRecipient, knownPeople } from "@/lib/recipients";
import { useAppStore, usePersona } from "@/lib/store";
import { BottomSheet } from "@/components/BottomSheet";
import { EmptyState, FlowPage, Fresh, primaryCls, RadioPills, secondaryCls, Warning } from "@/components/flow/kit";
import { PlusIcon } from "@/components/icons";
import { SwitchRow } from "@/components/ui/Switch";
import { Group, inputCls, RowLink } from "./parts";

const NOTICES: { kind: NoticeSetting; label: string; hint: string }[] = [
  { kind: "incoming", label: "Something arrives", hint: "Tokens sent to you, on any network" },
  { kind: "position", label: "Position alerts", hint: "Big moves, and getting close to liquidation" },
  { kind: "resolved", label: "Predictions decided", hint: "Won or lost, and what was paid" },
  { kind: "copy", label: "Traders you copy", hint: "Each trade waits for your approval. With this off, you'll find them in Following" },
];

/** Currency, networks, contacts, notifications and personalization. */
export function SettingsScreen() {
  const see = useSearchParams().get("see");
  if (see === "currency") return <Currency />;
  if (see === "networks") return <Networks />;
  if (see === "contacts") return <Contacts />;
  if (see === "notifications") return <Notifications />;
  if (see === "home") return <Personalize />;
  return <Overview />;
}

function Overview() {
  const s = useAppStore((x) => x.settings);
  const contacts = usePersona((p) => p.contacts.length);
  const notices = usePersona((p) => p.noticeTypes);
  const on = Object.values(notices).filter(Boolean).length;
  return (
    <FlowPage title="Settings">
      <Group>
        <RowLink href="/settings?see=home" label="Personalize Home" hint={s.personalize ? "On. See why each shortcut was picked" : "Off"} />
        <RowLink href="/settings?see=currency" label="Currency" hint={s.alsoShow === "none" ? "US dollars" : `US dollars, and ${s.alsoShow}`} />
        <RowLink href="/settings?see=networks" label="Networks" hint={`${NETWORKS.length - s.networksOff.length} of ${NETWORKS.length} on`} />
        <RowLink href="/settings?see=contacts" label="Contacts" hint={contacts === 0 ? "None yet" : `${contacts} saved`} />
        <RowLink href="/settings?see=notifications" label="Notifications" hint={on === NOTICES.length ? "All on" : on === 0 ? "All off, except safety" : `${on} of ${NOTICES.length} on`} />
      </Group>
      <Group>
        <RowLink href="/security" label="Security and privacy" />
        <RowLink href="/help" label="Help" />
      </Group>
    </FlowPage>
  );
}

function Currency() {
  const also = useAppStore((s) => s.settings.alsoShow);
  const set = useAppStore((s) => s.setSettings);
  return (
    <FlowPage title="Currency">
      <p className="text-secondary">Prices and balances are in US dollars. You can show your total in a second currency too.</p>
      <RadioPills
        legend="Also show"
        options={[
          { id: "none", label: "Nothing else" },
          { id: "EUR", label: "Euros" },
          { id: "GBP", label: "Pounds" },
        ]}
        value={also}
        onChange={(alsoShow) => set({ alsoShow })}
      />
      <p role="status" className="text-sm text-muted">
        {also === "none" ? "Only US dollars show." : `$100.00 is about ${inCurrency(100, also)} at the sample rate. It shows under your total on Home and in Money.`}
      </p>
    </FlowPage>
  );
}

function Networks() {
  const off = useAppStore((s) => s.settings.networksOff);
  const set = useAppStore((s) => s.setSettings);
  return (
    <FlowPage title="Networks">
      <Group note="Turning one off takes it out of Send and Swap. What you hold there still counts in your balance.">
        {NETWORKS.map((n, i) => (
          <SwitchRow
            key={n.id}
            label={n.id}
            hint={i === 0 ? `${n.note} Always on` : `${n.note} · fees paid in ${n.feeTicker}`}
            on={!off.includes(n.id)}
            disabled={i === 0}
            onChange={(on) => set({ networksOff: on ? off.filter((x) => x !== n.id) : [...off, n.id] })}
          />
        ))}
      </Group>
      <p className="text-sm text-secondary">
        You rarely need to think about these. The app picks where to send from and says why.{" "}
        <Link href="/help?see=networks" className="font-medium text-accent underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent">
          What is a network?
        </Link>
      </p>
    </FlowPage>
  );
}

function Notifications() {
  const types = usePersona((p) => p.noticeTypes);
  const patch = useAppStore((s) => s.patch);
  return (
    <FlowPage title="Notifications">
      <Group note="Safety alerts, like a risky approval, can't be turned off. They show on Home until you deal with them.">
        {NOTICES.map((n) => (
          <SwitchRow key={n.kind} label={n.label} hint={n.hint} on={types[n.kind]} onChange={(on) => patch((p) => ({ noticeTypes: { ...p.noticeTypes, [n.kind]: on } }))} />
        ))}
      </Group>
    </FlowPage>
  );
}

// ---------- Contacts ----------

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

function Contacts() {
  const contacts = usePersona((p) => p.contacts);
  const [editing, setEditing] = useState<Contact | "new" | null>(null);
  const [said, setSaid] = useState("");
  return (
    <FlowPage
      title="Contacts"
      footer={
        <button type="button" onClick={() => setEditing("new")} className={primaryCls}>
          <PlusIcon size={18} className="mr-2" />
          Add a contact
        </button>
      }
    >
      <p role="status" className={said ? "text-sm text-secondary" : "sr-only"}>
        {said}
      </p>
      {contacts.length === 0 ? (
        <EmptyState title="No contacts yet" body="Save someone once, and you never have to check their address again. Names stay on this device." />
      ) : (
        <Group>
          {contacts.map((c) => (
            <div key={c.id} className="flex min-h-[60px] items-center gap-1 pl-4 pr-1">
              <button type="button" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`} className="min-h-[52px] min-w-0 flex-1 rounded-card text-left focus-visible:outline-2 focus-visible:outline-accent">
                <span className="block truncate font-medium">{c.name}</span>
                <span className="block text-sm text-muted">{short(c.address)}</span>
              </button>
              <Link href={`/send?to=${c.address}`} aria-label={`Send to ${c.name}`} className="flex min-h-[44px] items-center px-3 text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
                Send
              </Link>
            </div>
          ))}
        </Group>
      )}
      {editing && (
        <ContactSheet
          key={editing === "new" ? "new" : editing.id}
          contact={editing === "new" ? null : editing}
          onClose={(msg) => {
            setEditing(null);
            if (msg) setSaid(msg);
          }}
        />
      )}
    </FlowPage>
  );
}

function ContactSheet({ contact, onClose }: { contact: Contact | null; onClose: (msg?: string) => void }) {
  const patch = useAppStore((s) => s.patch);
  const contacts = usePersona((p) => p.contacts);
  const recents = usePersona((p) => p.recents);
  const [name, setName] = useState(contact?.name ?? "");
  const [address, setAddress] = useState(contact?.address ?? "");
  const [tried, setTried] = useState(false);
  const others = contacts.filter((c) => c.id !== contact?.id);
  const clean = name.trim().replace(/\s+/g, " ");
  const who = /^0x/i.test(address.trim()) ? checkRecipient(address, knownPeople(others, recents, [])) : null;
  const dupe = who?.ok && who.known?.kind === "contact" ? who.known.name : null;
  const nameWrong = !clean ? "Give them a name." : others.some((c) => c.name.toLowerCase() === clean.toLowerCase()) ? `You already have a ${clean}. Pick another name.` : "";
  const addressWrong = !address.trim() ? "Paste their address." : !who ? "An address starts with 0x." : !who.ok ? who.why : dupe ? `This is already saved as ${dupe}.` : "";
  const lookalike = who?.ok ? who.lookalike : null;

  const save = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (nameWrong || addressWrong) return;
    const c: Contact = { id: contact?.id ?? `c-${address.trim().toLowerCase()}`, name: clean, address: address.trim() };
    patch((p) => ({ contacts: contact ? p.contacts.map((x) => (x.id === c.id ? c : x)) : [...p.contacts, c] }));
    onClose(`${clean} is saved.`);
  };

  return (
    <BottomSheet open onClose={() => onClose()} title={contact ? "Edit contact" : "Add a contact"} inPhoneFrame>
      <form onSubmit={save} noValidate className="space-y-4">
        <label className="block text-sm font-medium text-secondary">
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="off" aria-invalid={tried && !!nameWrong} aria-describedby="c-name-err" className={inputCls} />
          <span id="c-name-err" role="alert" className="mt-1 block font-normal text-loss">
            {tried && nameWrong}
          </span>
        </label>
        <label className="block text-sm font-medium text-secondary">
          Address
          <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="0x…" autoComplete="off" autoCapitalize="none" spellCheck={false} aria-invalid={tried && !!addressWrong} aria-describedby="c-addr-err" className={inputCls} />
          <span id="c-addr-err" role="alert" className="mt-1 block font-normal text-loss">
            {tried && addressWrong}
          </span>
        </label>
        {lookalike && <Warning>This starts and ends like {lookalike.name || "an address you've used"}, but it&apos;s a different one. Check it with them before you save it.</Warning>}
        <button type="submit" className={primaryCls}>
          Save
        </button>
        {contact && (
          <button
            type="button"
            className={secondaryCls}
            onClick={() => {
              patch((p) => ({ contacts: p.contacts.filter((x) => x.id !== contact.id) }));
              onClose(`${contact.name} is removed. Past transactions stay in Activity.`);
            }}
          >
            Remove {contact.name}
          </button>
        )}
      </form>
    </BottomSheet>
  );
}

// ---------- Personalization ----------

function Personalize() {
  const on = useAppStore((s) => s.settings.personalize);
  const set = useAppStore((s) => s.setSettings);
  const user = useAppStore((s) => s.userState);
  const row = useAppStore((s) => s.pinnedShortcuts[s.userState]);
  const usage = useAppStore((s) => s.usage[s.userState]);
  const setShortcuts = useAppStore((s) => s.setShortcuts);
  const extension = useAppStore((s) => s.device === "extension");
  const { data } = usePortfolio();
  const [slot, setSlot] = useState<number | null>(null);

  const why = (id: ActionId) => {
    const n = usage[id] ?? 0;
    const times = n === 1 ? "once" : `${n} times`;
    if (!shortcutsFor(user, on).includes(id)) return "You pinned this";
    if (!on || user !== "trader") return n > 0 ? `A common start. You've used it ${times}` : "A common start for everyone";
    return `You've used it ${times}`;
  };
  const turn = (personalize: boolean) => {
    const users: UserState[] = ["new", "holder", "trader"];
    set({ personalize });
    useAppStore.setState({ pinnedShortcuts: Object.fromEntries(users.map((u) => [u, shortcutsFor(u, personalize)])) as Record<UserState, ActionId[]> });
  };
  const spare = ACTIONS.filter((a) => !row.includes(a.id) && !(extension && MOBILE_ONLY.includes(a.id)));
  const usual = shortcutsFor(user, on);
  const changed = row.join() !== usual.join();

  return (
    <Fresh>
      <FlowPage title="Personalize Home">
        <Group note="Worked out on this device. Safety alerts show either way.">
          <SwitchRow label="Personalize" hint={on ? "Shortcuts, Explore picks and tips fit how you use the app" : "The same shortcuts for everyone, no picks and no tips"} on={on} onChange={turn} />
        </Group>
        <Group title={`Your ${row.length} shortcuts`} note="They only change when you change them.">
          {row.map((id, i) => {
            const a = actionById(id);
            return (
              <div key={id} className="flex min-h-[64px] items-center gap-3 py-2 pl-4 pr-1">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-raised">
                  <a.icon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{a.label}</span>
                  <span className="block text-sm text-muted">{why(id)}</span>
                </span>
                <button type="button" onClick={() => setSlot(i)} aria-label={`Change ${a.label}`} className="min-h-[44px] px-3 text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
                  Change
                </button>
              </div>
            );
          })}
        </Group>
        {changed && (
          <button type="button" onClick={() => setShortcuts(usual)} className={secondaryCls}>
            {on && user === "trader" ? "Go back to what I use most" : "Go back to the usual four"}
          </button>
        )}
        {data && on && !data.firstSession && (
          <p className="text-sm text-secondary">Explore picks come from what you hold. Each one says why it&apos;s there, and you can remove it.</p>
        )}
        <BottomSheet open={slot !== null} onClose={() => setSlot(null)} title={slot === null ? "" : `Replace ${actionById(row[slot]).label}`} inPhoneFrame>
          <ul>
            {spare.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => {
                    setShortcuts(row.map((x, i) => (i === slot ? a.id : x)));
                    setSlot(null);
                  }}
                  className="flex min-h-[56px] w-full items-center gap-3 rounded-card px-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <a.icon size={20} className="text-secondary" />
                  <span>
                    <span className="block font-medium">{a.label}</span>
                    <span className="block text-sm text-muted">{a.description}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </BottomSheet>
      </FlowPage>
    </Fresh>
  );
}

