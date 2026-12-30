"use client";

import { PRINTS, SHOP } from "@/data/shop";
import { shortAddress } from "@/lib/market";
import { useAddress } from "@/lib/balanceService";
import { useAppStore, usePersona } from "@/lib/store";

const btn = "min-h-[44px] rounded-full px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f4a4f]";

/**
 * The page behind the wallet in the Extension view. Made up, and light on
 * purpose, so it is clear which part is the site and which is the wallet.
 */
export function FakeSite() {
  const ask = useAppStore((s) => s.setSiteAsk);
  const connected = usePersona((p) => p.sites.some((x) => x.siteId === SHOP.id));
  const address = useAddress();
  return (
    <section aria-label={`${SHOP.name}, a sample website`} className="absolute inset-0 flex flex-col overflow-hidden bg-[#f6f1e7] text-[#22302f] lg:right-[320px]">
      <div className="flex h-12 shrink-0 items-center gap-3 bg-[#dfe3e4] px-4 text-sm text-[#3c4a4a]">
        <span aria-hidden className="flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-3 w-3 rounded-full bg-[#a9b3b4]" />
          ))}
        </span>
        <span className="min-w-0 max-w-md flex-1 truncate rounded-full bg-white px-4 py-1.5">{SHOP.host}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-16 sm:pl-8 md:pr-[412px]">
        <header className="flex flex-wrap items-center gap-4 py-5">
          <p className="font-display text-xl font-semibold">{SHOP.name}</p>
          <button type="button" onClick={() => ask({ kind: connected ? "manage" : "connect" })} className={`${btn} border border-[#22302f] hover:bg-[#ebe3d3]`}>
            {connected && address ? `Connected ${shortAddress(address)}` : "Connect"}
          </button>
        </header>
        <div className="max-w-[420px] pt-2">
          <h1 className="font-display text-3xl font-semibold leading-tight">Prints from people who live by the sea</h1>
          <p className="mt-3 text-[#4a5a58]">Small editions, three at a time. This is a sample site with made-up artists.</p>
        </div>
        <ul className="mt-6 grid max-w-[640px] grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-5">
          {PRINTS.map((p) => (
            <li key={p.id} className="flex items-center gap-4">
              <div aria-hidden className="h-32 w-24 shrink-0 rounded-lg" style={{ background: p.art }} />
              <div>
                <p className="font-medium">{p.name}</p>
                <p className="text-sm text-[#4a5a58]">{p.by}</p>
                <button type="button" onClick={() => ask({ kind: "buy", item: p.id })} aria-label={`Buy ${p.name} for $${p.usd}`} className={`${btn} mt-2 bg-[#1f4a4f] text-white hover:bg-[#173a3e]`}>
                  Buy · ${p.usd}
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
