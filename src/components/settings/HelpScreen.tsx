"use client";

import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useAppStore } from "@/lib/store";
import { ConditionBanner } from "@/components/ConditionNotice";
import { EmptyState, FlowPage, Fresh, primaryCls, RadioPills, SearchField, Warning } from "@/components/flow/kit";
import { CheckIcon } from "@/components/icons";
import { Group, inputCls, RowLink } from "./parts";

type Lesson = { id: string; title: string; hint: string; points: { head: string; body: string }[]; next: { label: string; href: string } };

/** Under a minute each. The point first, then why, then what to do. */
const LESSONS: Lesson[] = [
  {
    id: "fees",
    title: "Fees",
    hint: "Who gets them, and why they change",
    points: [
      { head: "Every move on a network costs a little", body: "It pays the computers that record it. Main networks cost a few cents here, smaller ones about a cent." },
      { head: "Each network wants its own token", body: "Most take ETH. If you don't have any, the app takes the fee from what you're moving, and tells you." },
      { head: "You always see it first", body: "The total fee is on the review screen. Nothing is added after you confirm." },
    ],
    next: { label: "See a fee on a swap", href: "/swap" },
  },
  {
    id: "networks",
    title: "Networks",
    hint: "Why one token can be in several places",
    points: [
      { head: "A network is a record of who owns what", body: "There are many, and they don't share. The same token can sit on two of them." },
      { head: "Your balance adds them up", body: "Home shows one total. Tap a token to see where each part is." },
      { head: "The app does the moving", body: "If you need a token somewhere else, it moves it and shows the cost. When someone sends to you, check that they pick a network on your Receive screen." },
    ],
    next: { label: "Choose which networks you use", href: "/settings?see=networks" },
  },
  {
    id: "approvals",
    title: "Approvals",
    hint: "What sites can do with your tokens",
    points: [
      { head: "Connecting only shows your address", body: "The site can see what you hold. It can't move anything." },
      { head: "An approval lets a site spend a token", body: "Some have no limit and never run out. If that site is hacked years later, the approval still works." },
      { head: "Take back the ones you don't use", body: "It's one tap and costs about a cent. You can always approve again." },
    ],
    next: { label: "Check my approvals", href: "/security?see=approvals" },
  },
  {
    id: "perps",
    title: "Perps",
    hint: "Trading with borrowed funds, and how it goes wrong",
    points: [
      { head: "You put in some, and borrow the rest", body: "At 5x, $20 of yours controls a $100 trade. Gains and losses are both on the $100." },
      { head: "If it goes too far, it closes by itself", body: "That's liquidation. You lose what you put in. At 5x, a move of about 19% does it. At 10x, less than 10%." },
      { head: "Most people don't need these", body: "If you try one, start at the lowest leverage, with an amount you could lose, and set a stop loss." },
    ],
    next: { label: "Look at the markets", href: "/explore?room=trade&kind=perps" },
  },
  {
    id: "predictions",
    title: "Predictions",
    hint: "What a 38¢ share means",
    points: [
      { head: "The price is the chance", body: "A Yes share at 38¢ means people think it's about 38% likely." },
      { head: "Right pays $1, wrong pays nothing", body: "You can't lose more than you put in, but you can lose all of it." },
      { head: "You don't have to wait", body: "You can sell early at the going price. If you're right at the end, you're paid without doing anything." },
    ],
    next: { label: "See open questions", href: "/explore?room=predict" },
  },
];

export function HelpScreen() {
  const see = useSearchParams().get("see");
  if (see === "support")
    return (
      <Fresh key={see}>
        <Support />
      </Fresh>
    );
  const lesson = LESSONS.find((l) => l.id === see);
  return lesson ? <LessonPage lesson={lesson} /> : <Overview />;
}

function Overview() {
  const [q, setQ] = useState("");
  const find = q.trim().toLowerCase();
  const hits = LESSONS.filter((l) => !find || [l.title, l.hint, ...l.points.flatMap((p) => [p.head, p.body])].join(" ").toLowerCase().includes(find));
  return (
    <FlowPage title="Help">
      <SearchField value={q} onChange={setQ} label="Search help" placeholder="Search help" />
      {hits.length > 0 ? (
        <Group title="Short lessons">
          {hits.map((l) => (
            <RowLink key={l.id} href={`/help?see=${l.id}`} label={l.title} hint={l.hint} />
          ))}
        </Group>
      ) : (
        <EmptyState title="No lesson on that" body="Ask support instead. A person reads every message." />
      )}
      <Group title="Still stuck?">
        <RowLink href="/help?see=support" label="Contact support" hint="Usually answers within a day" />
      </Group>
    </FlowPage>
  );
}

function LessonPage({ lesson }: { lesson: Lesson }) {
  const others = LESSONS.filter((l) => l !== lesson);
  const then = LESSONS[LESSONS.indexOf(lesson) + 1] ?? others[0];
  return (
    <FlowPage title={lesson.title} subtitle="Under a minute">
      <ol className="space-y-3">
        {lesson.points.map((p, i) => (
          <li key={p.head} className="flex gap-3 rounded-card border border-border bg-surface p-4">
            <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-raised font-display text-sm font-semibold text-accent">
              {i + 1}
            </span>
            <span>
              <span className="block font-medium">{p.head}</span>
              <span className="mt-1 block text-sm text-secondary">{p.body}</span>
            </span>
          </li>
        ))}
      </ol>
      <Group>
        <RowLink href={lesson.next.href} label={lesson.next.label} />
        <RowLink href={`/help?see=${then.id}`} label={`Next lesson: ${then.title}`} />
      </Group>
    </FlowPage>
  );
}

type Topic = "missing" | "wrong" | "scam" | "other";
const FIRST: Record<Topic, { text: string; link: { label: string; href: string } }> = {
  missing: { text: "It may still be on its way. Activity shows anything pending, and what you can do about it.", link: { label: "Open Activity", href: "/history" } },
  wrong: { text: "A confirmed send can't be undone, by us or anyone. If it's still pending, you can cancel it in Activity.", link: { label: "Open Activity", href: "/history" } },
  scam: { text: "First, take back anything the site can spend. That stops it taking more.", link: { label: "Check approvals", href: "/security?see=approvals" } },
  other: { text: "The short lessons cover fees, networks, approvals, perps and predictions.", link: { label: "See lessons", href: "/help" } },
};

function Support() {
  const offline = useAppStore((s) => s.condition === "offline");
  const [topic, setTopic] = useState<Topic>("missing");
  const [text, setText] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const empty = text.trim().length < 10;

  if (sent)
    return (
      <FlowPage title="Contact support">
        <section role="status" className="flex flex-col items-center gap-3 py-8 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gain/15 text-gain">
            <CheckIcon size={28} strokeWidth={2.25} />
          </span>
          <h2 className="font-display text-xl font-semibold">Sample message sent</h2>
          <p className="text-sm text-secondary">In the real app, a reply would come within a day. In this demo, it stayed on this device.</p>
        </section>
        <Group>
          <RowLink href="/help" label="Back to Help" />
        </Group>
      </FlowPage>
    );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!empty && !offline) setSent(true);
  };
  return (
    <FlowPage title="Contact support">
      <ConditionBanner />
      <Warning>Support never asks for your recovery phrase or passcode. Anyone who does is trying to steal from you.</Warning>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5">
        <RadioPills
          legend="What happened?"
          options={[
            { id: "missing", label: "Something is missing" },
            { id: "wrong", label: "Sent to the wrong place" },
            { id: "scam", label: "I think I was scammed" },
            { id: "other", label: "Something else" },
          ]}
          value={topic}
          onChange={setTopic}
        />
        <Group title="Try this first">
          <p className="px-4 py-3 text-sm text-secondary">{FIRST[topic].text}</p>
          <RowLink {...FIRST[topic].link} />
        </Group>
        <label className="block text-sm font-medium text-secondary">
          Tell us more
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={600} aria-invalid={tried && empty} aria-describedby="support-err" placeholder="What you did, and what you expected" className={`${inputCls} py-3`} />
          <span id="support-err" role="alert" className="mt-1 block font-normal text-loss">
            {tried && empty && "Add a few words so we can help."}
          </span>
        </label>
        <button type="submit" disabled={offline} className={primaryCls}>
          {offline ? "You're offline. Connect to send" : "Send"}
        </button>
      </form>
    </FlowPage>
  );
}
