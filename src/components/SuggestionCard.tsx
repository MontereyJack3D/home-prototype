import type { Suggestion } from "@/data/mock";
import { BridgeIcon, CandlesIcon, CheckIcon, InfoIcon, SavingsIcon, ShieldIcon, SwapIcon } from "@/components/icons";

export type SuggestionCardProps = {
  suggestion: Suggestion;
  onReview?: () => void;
  /** Mutes this suggestion type for 14 days. Safety suggestions cannot be muted. */
  onNotNow?: () => void;
};

// The card says plainly what kind of action it is.
const KIND = {
  safety: { label: "Safety", Icon: ShieldIcon, cls: "text-loss bg-loss/10" },
  swap: { label: "This is a swap", Icon: SwapIcon, cls: "text-accent bg-accent/10" },
  bridge: { label: "This is a bridge", Icon: BridgeIcon, cls: "text-accent bg-accent/10" },
  leverage: { label: "Uses leverage", Icon: CandlesIcon, cls: "text-warning bg-warning/10" },
  setup: { label: "Setup", Icon: CheckIcon, cls: "text-gain bg-gain/10" },
  stake: { label: "This is staking", Icon: SavingsIcon, cls: "text-accent bg-accent/10" },
  general: { label: "Suggestion", Icon: InfoIcon, cls: "text-secondary bg-raised" },
} as const;

/** One suggestion at a time, never above holdings. */
export function SuggestionCard({ suggestion: s, onReview, onNotNow }: SuggestionCardProps) {
  const k = KIND[s.kind];
  const Icon = k.Icon;
  const safety = s.kind === "safety";

  return (
    <section
      aria-label={`Suggestion: ${s.title}`}
      className={`rounded-card border p-4 ${safety ? "border-loss/40 bg-loss/5" : "border-border bg-surface"}`}
    >
      <span className={`inline-flex items-center gap-2 rounded-pill px-2 py-1 text-xs font-medium ${k.cls}`}>
        <Icon size={12} strokeWidth={2.25} />
        {k.label}
      </span>
      <h3 className="mt-2 font-display text-base font-semibold">{s.title}</h3>
      <p className="mt-1 text-sm text-secondary">{s.body}</p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onReview}
          aria-label={s.kind === "general" ? s.cta : `Review: ${s.cta}`}
          className="min-h-[44px] flex-1 rounded-pill bg-accent px-4 text-sm font-semibold text-bg hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {/* A trade gets reviewed. Everything else says what the button does. */}
          {s.kind === "general" ? s.cta : "Review"}
        </button>
        {!safety && (
          <button
            type="button"
            onClick={onNotNow}
            className="min-h-[44px] rounded-pill border border-border px-4 text-sm font-medium text-secondary hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
          >
            Not now
          </button>
        )}
      </div>
    </section>
  );
}
