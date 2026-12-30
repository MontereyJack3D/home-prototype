"use client";

import { useState } from "react";
import { AlertTriangleIcon, CheckIcon } from "@/components/icons";
import { primaryCls } from "@/components/flow/kit";

type Question = { ask: string; answers: { text: string; right?: boolean; explain: string }[] };

const QUESTIONS: Question[] = [
  {
    ask: "You put in $25 at 10x. How big is your trade?",
    answers: [
      { text: "$25", explain: "$25 is only what you put in. At 10x, the trade is ten times that." },
      { text: "$250", right: true, explain: "Right. You win or lose as if you had $250 in it." },
      { text: "$10", explain: "10x means ten times what you put in, not $10." },
    ],
  },
  {
    ask: "The price reaches your liquidation price. What happens?",
    answers: [
      { text: "The trade waits for the price to come back", explain: "It doesn't wait. It closes by itself, even if the price recovers a minute later." },
      { text: "I get asked what to do", explain: "There's no time to ask. It closes by itself." },
      { text: "It closes, and I lose what I put in", right: true, explain: "Right. That's why the app always shows how far away it is." },
    ],
  },
  {
    ask: "Which one gives the price more room before that happens?",
    answers: [
      { text: "Lower leverage", right: true, explain: "Right. At 2x the price can move about 48%. At 10x, 9.5%." },
      { text: "Higher leverage", explain: "It's the other way round. More leverage means a smaller move closes the trade." },
      { text: "It makes no difference", explain: "It makes a big one. At 2x there is about 48% of room. At 10x, 9.5%." },
    ],
  },
];

/** Three questions before a first perps trade. A wrong answer explains, then lets them try again. */
export function PerpCheck({ onPass }: { onPass: () => void }) {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const q = QUESTIONS[at];
  const answer = picked === null ? null : q.answers[picked];
  const last = at === QUESTIONS.length - 1;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Question {at + 1} of {QUESTIONS.length}. You only do this once.
      </p>
      <h3 className="font-display text-lg font-semibold leading-snug">{q.ask}</h3>
      <div className="grid gap-2">
        {q.answers.map((a, i) => {
          const on = picked === i;
          return (
            <button
              key={a.text}
              type="button"
              disabled={!!answer?.right}
              aria-pressed={on}
              onClick={() => setPicked(i)}
              className={`flex min-h-[52px] items-center justify-between gap-3 rounded-card border px-4 py-2 text-left font-medium focus-visible:outline-2 focus-visible:outline-accent ${on ? (a.right ? "border-gain bg-gain/10" : "border-warning bg-warning/10") : "border-border hover:bg-raised"}`}
            >
              {a.text}
              {on && (a.right ? <CheckIcon size={18} strokeWidth={2.25} className="shrink-0 text-gain" /> : <AlertTriangleIcon size={18} className="shrink-0 text-warning" />)}
            </button>
          );
        })}
      </div>
      <p role="status" className="min-h-[40px] text-sm text-secondary">
        {answer && (
          <>
            {answer.explain}
            {!answer.right && " Try again."}
          </>
        )}
      </p>
      {answer?.right && (
        <button
          type="button"
          className={primaryCls}
          onClick={() => {
            if (last) return onPass();
            setAt(at + 1);
            setPicked(null);
          }}
        >
          {last ? "Go to the review" : "Next question"}
        </button>
      )}
    </div>
  );
}
