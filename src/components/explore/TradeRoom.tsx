"use client";

import Link from "next/link";
import { useState } from "react";
import type { Portfolio } from "@/lib/balanceService";
import { formatPrice, formatUsd } from "@/lib/format";
import { HIDDEN } from "@/components/BalanceBlock";
import { TokenAvatar } from "@/components/TokenRow";
import { ChevronRightIcon } from "@/components/icons";
import { PERP_SYMBOLS, RWAS, TRADE_KINDS, type TradeKind } from "@/data/explore";
import { MARKET, marketBySymbol, type MarketInfo } from "@/lib/market";
import { useAppStore } from "@/lib/store";
import { PerpTicket } from "@/components/perps/PerpTicket";
import type { PerpSide } from "@/lib/perps";
import { card, ChangeText, Chips, Spark } from "./parts";

const rowCls =
  "flex min-h-[64px] w-full items-center gap-3 px-3 py-2 text-left hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent";

/** Everything with a price. Tokens, RWAs and perps share one list, so there is one place to look. */
export function TradeRoom({ data, startKind, openPerp, startSide }: { data: Portfolio; startKind: TradeKind; openPerp?: string | null; startSide: PerpSide }) {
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
              <Link href={`/token/${r.symbol}`} className={rowCls}>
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
              </Link>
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

      <PerpTicket key={perp?.symbol ?? "none"} market={perp} startSide={startSide} experienced={!!data.perps} onClose={() => setPerp(null)} />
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
