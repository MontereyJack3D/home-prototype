"use client";

import { useState } from "react";
import { IMPORTS } from "@/data/samples";
import { usePortfolio } from "@/lib/balanceService";
import { formatPrice } from "@/lib/format";
import { marketBySymbol } from "@/lib/market";
import { useAppStore } from "@/lib/store";
import { useRouter } from "next/navigation";
import { ConditionBanner } from "@/components/ConditionNotice";
import { AlertTriangleIcon, CheckIcon, LayersIcon } from "@/components/icons";
import { TokenAvatar } from "@/components/TokenRow";
import { FlowPage, Fresh, MainButton, secondaryCls, type Problem } from "@/components/flow/kit";
import { ReviewCard, ReviewRow } from "@/components/onboarding/parts";

/** Add something that is not showing. Adding is free and moves nothing, so the only step is a clear look at what it is. */
export function ImportFlow() {
  return (
    <Fresh>
      <Import />
    </Fresh>
  );
}

function Import() {
  const router = useRouter();
  const record = useAppStore((s) => s.record);
  const { data } = usePortfolio();
  const [address, setAddress] = useState("");
  const [found, setFound] = useState<(typeof IMPORTS)[number] | null>(null);
  const [agreed, setAgreed] = useState(false);
  const q = address.trim();
  const hit = IMPORTS.find((i) => i.address.toLowerCase() === q.toLowerCase());

  const problem: Problem | null = !q
    ? { text: "Paste the token or NFT address.", fix: { label: "Use a sample address", run: () => setAddress(IMPORTS[0].address) } }
    : !/^0x[0-9a-f]{40}$/i.test(q)
      ? { text: `That isn't a full address. It has ${q.length} characters and needs 42.`, fix: { label: "Clear it", run: () => setAddress("") } }
      : !hit
        ? { text: "We looked on every network and found nothing at this address.", fix: { label: "Try another address", run: () => setAddress("") } }
        : null;

  if (found) {
    const m = found.kind === "token" ? marketBySymbol(found.symbol)! : null;
    const item = found.kind === "nft" ? found.item : null;
    const name = m?.name ?? item!.name;
    const risky = !!m?.unlisted || !!item?.unverified;
    const already = m ? data?.tokens.some((t) => t.symbol === m.symbol) : data?.collectibles.some((c) => c.id === item!.id);
    const add = () => {
      const id = record({
        effects: m ? [{ t: "token", symbol: m.symbol, network: m.networks[0], qty: 0 }] : [{ t: "collectible", item: item! }],
        tx: {
          kind: "collect",
          title: `Added ${name}`,
          detail: m ? "Now shows on Home" : "Now shows under Collectibles",
          amountUsd: 0,
          direction: "move",
          symbol: m?.symbol,
          feeUsd: 0,
          networks: [m?.networks[0] ?? "Network A"],
          why: `Adding only changes what you see, so it's free.${risky ? " It isn't on a verified list, so don't open links or approve anything it asks for." : ""}`,
          next: { label: "See it on Home", href: "/home" },
        },
      });
      router.replace(`/receipt?id=${id}`);
    };
    return (
      <FlowPage
        title="Is this it?"
        onBack={() => setFound(null)}
        footer={
          already ? (
            <MainButton onClick={() => router.push("/home")}>Already on Home. Show me</MainButton>
          ) : (
            <MainButton onClick={add} problem={risky && !agreed ? { text: "Read the warning, then tick the box.", fix: { label: "Don't add it", run: () => setFound(null) } } : null}>
              {risky ? "Add it anyway" : `Add ${name}`}
            </MainButton>
          )
        }
      >
        <ConditionBanner />
        <section className="flex flex-col items-center gap-2 pt-2 text-center">
          {m ? (
            <TokenAvatar symbol={m.symbol} ticker={m.ticker} size={64} />
          ) : (
            <span className="flex h-24 w-24 items-center justify-center rounded-card bg-gradient-to-br from-accent/40 to-gain/30 text-fg">
              <LayersIcon size={32} />
            </span>
          )}
          <h2 className="font-display text-xl font-semibold">{name}</h2>
          <p className={`flex items-center gap-1 text-sm ${risky ? "text-warning" : "text-gain"}`}>
            {risky ? <AlertTriangleIcon size={16} /> : <CheckIcon size={16} strokeWidth={2.25} />}
            {risky ? "Not on a verified list" : "On a verified list"}
          </p>
        </section>
        {risky && (
          <section role="alert" className="rounded-card border border-warning/50 bg-warning/10 p-4 text-sm">
            <h3 className="font-semibold">Nobody has checked who made this</h3>
            <p className="mt-1 text-secondary">Anyone can make a {m ? "token" : "collectible"} with any name. If a stranger told you to add it, it is probably a scam. Never pay a fee to &ldquo;unlock&rdquo; or &ldquo;claim&rdquo; it.</p>
            <label className="mt-2 flex min-h-[44px] cursor-pointer items-center gap-3 font-medium">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="h-5 w-5 accent-[var(--color-accent)]" />I understand and still want to see it
            </label>
          </section>
        )}
        <ReviewCard>
          <ReviewRow label="Address" value={<span className="font-mono text-xs break-all">{found.address}</span>} />
          <ReviewRow label="Network" value={m?.networks[0] ?? "Network A"} />
          {m ? <ReviewRow label="Price" value={formatPrice(m.priceUsd)} /> : <ReviewRow label="Made on" value={item!.from} />}
          <ReviewRow label="Total fee" value="No fee" note="Nothing moves. This only changes what Home shows." />
        </ReviewCard>
      </FlowPage>
    );
  }

  return (
    <FlowPage title="Import token or NFT" footer={<MainButton problem={problem} onClick={() => setFound(hit!)}>Look it up</MainButton>}>
      <ConditionBanner />
      <p className="text-sm text-secondary">Something you own that isn&apos;t showing? Paste its address and we&apos;ll find it, on any network.</p>
      <div>
        <label htmlFor="import-address" className="text-sm font-medium text-secondary">
          Token or NFT address
        </label>
        <textarea
          id="import-address"
          rows={2}
          value={address}
          onChange={(e) => setAddress(e.target.value.replace(/\s/g, ""))}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="Starts with 0x"
          className="mt-1 w-full resize-none rounded-card border border-border bg-raised p-3 font-mono text-sm text-fg placeholder:text-muted focus:border-accent focus:outline-none"
        />
      </div>
      <section aria-label="Samples to try">
        <h2 className="text-sm font-medium text-secondary">Samples to try</h2>
        <div className="mt-2 grid gap-2">
          {IMPORTS.map((i) => (
            <button key={i.address} type="button" onClick={() => setAddress(i.address)} className={secondaryCls}>
              {i.label}
            </button>
          ))}
        </div>
      </section>
    </FlowPage>
  );
}
