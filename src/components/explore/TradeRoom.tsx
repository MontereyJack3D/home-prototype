"use client";

import Link from "next/link";
import { useState } from "react";
import type { Portfolio } from "@/lib/balanceService";
import { formatPrice, formatUsd } from "@/lib/format";
import { HIDDEN } from "@/components/BalanceBlock";
import { BottomSheet } from "@/components/BottomSheet";
import { TokenAvatar } from "@/components/TokenRow";
import { ChevronRightIcon } from "@/components/icons";
import { PERP_SYMBOLS, RWAS, TRADE_KINDS, type TradeKind } from "@/data/explore";
import { MARKET, marketBySymbol, type MarketInfo } from "@/lib/market";
import { useAppStore } from "@/lib/store";
import { Amounts, card, ChangeText, Chips, primaryBtn, Spark } from "./parts";

const rowCls =
  "flex min-h-[64px] w-full items-center gap-3 px-3 py-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent";

/** Everything with a price. Tokens, RWAs and perps share one list, so there is one place to look. */
export function TradeRoom({ data, startKind, openPerp, onDone }: { data: Portfolio; startKind: TradeKind; openPerp?: string | null; onDone: (msg: string) => void }) {
  const [kind, setKind] = useState<TradeKind>(startKind);
  const [perp, setPerp] = useState<MarketInfo | null>(openPerp && PERP_SYMBOLS.includes(openPerp) ? marketBySymbol(openPerp)! : null);
  const privacy = useAppStore((s) => s.privacyMode);
  const heldUsd = new Map(data.tokens.filter((t) => !t.unverified).map((t) => [t.symbol, t.valueUsd]));
  const crypto = MARKET.filter((m) => !m.stable);
  const held = crypto.filter((m) => heldUsd.has(m.symbol)).sort((a, b) => heldUsd.get(b.symbol)! - heldUsd.get(a.symbol)!);
  const rest = crypto.filter((m) => !heldUsd.has(m.symbol)).sort((a, b) => b.marketCapUsd - a.marketCapUsd);

  const tokenRow = (m: MarketInfo) => (
    <li key={m.symbol}>
      <Link href={`/token/${m.symbol}`} className={rowCls}>
        <TokenAvatar symbol={m.symbol} ticker={m.ticker} size={36} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{m.name}</span>
          <span className="block truncate text-xs text-muted">
            {heldUsd.has(m.symbol) ? (
              <span className="text-accent">You hold {privacy ? HIDDEN : formatUsd(heldUsd.get(m.symbol)!)}</span>
            ) : (
              m.ticker
            )}
          </span>
        </span>
        <Spark market={m} />
        <span className="w-[84px] text-right">
          <span className="block font-display text-sm">{formatPrice(m.priceUsd)}</span>
          <span className="block text-xs">
            <ChangeText pct={m.changePct["1D"]} />
          </span>
        </span>
      </Link>
    </li>
  );

  const showAll = kind === "all";
  return (
    <div className="flex flex-col gap-5">
      <Chips label="Type" options={TRADE_KINDS} value={kind} onChange={setKind} />

      {(showAll || kind === "crypto") && held.length > 0 && (
        <Group id="t-held" title="You hold">
          {(showAll ? held.slice(0, 3) : held).map(tokenRow)}
        </Group>
      )}
      {(showAll || kind === "crypto") && (
        <Group id="t-crypto" title={held.length ? "More crypto" : "Crypto"} onMore={showAll ? () => setKind("crypto") : undefined}>
          {(showAll ? rest.slice(0, 3) : rest).map(tokenRow)}
        </Group>
      )}
      {(showAll || kind === "rwa") && (
        <Group id="t-rwa" title="Real-world assets" note="Tokens that follow something outside crypto">
          {RWAS.map((r) => (
            <li key={r.symbol}>
              <button type="button" onClick={() => onDone(`${r.name}: the buy screen isn't part of this prototype.`)} className={rowCls}>
                <TokenAvatar symbol={r.symbol} ticker={r.ticker} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{r.name}</span>
                  <span className="block truncate text-xs text-muted">{r.what}</span>
                </span>
                <span className="w-[84px] text-right">
                  <span className="block font-display text-sm">{formatPrice(r.priceUsd)}</span>
                  <span className="block text-xs">
                    <ChangeText pct={r.changePct} />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </Group>
      )}
      {(showAll || kind === "perps") && (
        <Group id="t-perps" title="Perps" note="Trade with borrowed money. You can lose all you put in.">
          {PERP_SYMBOLS.map((s) => marketBySymbol(s)!).map((m) => (
            <li key={m.symbol}>
              <button type="button" onClick={() => setPerp(m)} className={rowCls}>
                <TokenAvatar symbol={m.symbol} ticker={m.ticker} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{m.ticker} perp</span>
                  <span className="block text-xs text-warning">Uses leverage</span>
                </span>
                <Spark market={m} />
                <span className="w-[84px] text-right">
                  <span className="block font-display text-sm">{formatPrice(m.priceUsd)}</span>
                  <span className="block text-xs">
                    <ChangeText pct={m.changePct["1D"]} />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </Group>
      )}

      <PerpSheet market={perp} experienced={!!data.perps} onClose={() => setPerp(null)} onDone={onDone} />
    </div>
  );
}

function Group({ id, title, note, onMore, children }: { id: string; title: string; note?: string; onMore?: () => void; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <div className="flex min-h-[44px] items-center justify-between gap-3">
        <div>
          <h2 id={id} className="font-display text-base font-semibold">
            {title}
          </h2>
          {note && <p className="text-xs text-muted">{note}</p>}
        </div>
        {onMore && (
          <button type="button" onClick={onMore} className="-mr-2 flex min-h-[44px] items-center gap-1 px-2 text-sm font-medium text-accent">
            See all
            <ChevronRightIcon size={16} />
          </button>
        )}
      </div>
      <ul className={`mt-1 divide-y divide-border overflow-hidden ${card}`}>{children}</ul>
    </section>
  );
}

const LEVERS = [2, 5, 10];

/**
 * Opens on the lowest leverage and says, in dollars and percent, what would close the trade.
 * Someone who has never traded perps sees the lesson first.
 */
function PerpSheet({
  market,
  experienced,
  onClose,
  onDone,
}: {
  market: MarketInfo | null;
  experienced: boolean;
  onClose: () => void;
  onDone: (msg: string) => void;
}) {
  const [lever, setLever] = useState(2);
  const offline = useAppStore((s) => s.condition === "offline");
  const [amount, setAmount] = useState(25);
  // Sample maths: a position closes a little before losses reach the amount put in.
  const dropPct = 95 / lever;
  const liq = market ? market.priceUsd * (1 - dropPct / 100) : 0;

  return (
    <BottomSheet open={!!market} onClose={onClose} title={market ? `${market.ticker} perp` : "Perp"} inPhoneFrame>
      {market && (
        <div className="space-y-4">
          <p className="text-sm text-secondary">
            {experienced
              ? `You're choosing a long: it gains if ${market.ticker} goes up.`
              : `New to perps? You put in some of your own and borrow the rest. Gains and losses both get bigger. This example gains if ${market.ticker} goes up.`}
          </p>
          <div>
            <p className="mb-2 text-sm font-medium">You put in</p>
            <Amounts values={[10, 25, 50]} value={amount} onChange={setAmount} />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Leverage</p>
            <div role="radiogroup" aria-label="Leverage" className="grid grid-cols-3 gap-2">
              {LEVERS.map((l) => (
                <button
                  key={l}
                  type="button"
                  role="radio"
                  aria-checked={l === lever}
                  onClick={() => setLever(l)}
                  className={`min-h-[44px] rounded-pill border text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${
                    l === lever ? "border-accent bg-accent/10 text-fg" : "border-border text-secondary hover:bg-raised"
                  }`}
                >
                  {l}x
                </button>
              ))}
            </div>
          </div>
          <div aria-live="polite" className="rounded-card border border-warning/40 bg-warning/10 p-4">
            <p className="font-display text-base font-semibold">
              A {dropPct.toFixed(dropPct < 10 ? 1 : 0)}% drop would cost you all ${amount}
            </p>
            <p className="mt-1 text-sm text-secondary">
              If {market.ticker} falls to {formatPrice(Math.round(liq))}, the trade closes by itself. That&apos;s your liquidation price.
            </p>
            <div aria-hidden className="mt-3 h-2 overflow-hidden rounded-full bg-raised">
              <div className="h-full rounded-full bg-warning transition-[width]" style={{ width: `${dropPct}%` }} />
            </div>
            <p className="mt-1 text-xs text-muted">Room to fall before it closes. More leverage, less room.</p>
          </div>
          <button
            type="button"
            disabled={offline}
          className={primaryBtn}
            onClick={() => {
              onClose();
              onDone("The order screen isn't part of this prototype. Nothing was traded.");
            }}
          >
            {offline ? "You're offline" : <>Review ${amount} at {lever}x</>}
          </button>
        </div>
      )}
    </BottomSheet>
  );
}
