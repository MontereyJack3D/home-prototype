"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ART, cleanHost, findSite, PROPOSALS, siteById, type Site } from "@/data/explore";
import { PRINTS, SHOP } from "@/data/shop";
import { useAppStore, usePersona } from "@/lib/store";
import { useBack } from "@/components/ui/BackHeader";
import { IconButton } from "@/components/ui/IconButton";
import { ConditionBanner, LoadError } from "@/components/ConditionNotice";
import { ArrowLeftIcon, GlobeIcon, HomeIcon } from "@/components/icons";
import { SkeletonRow } from "@/components/ui/Skeleton";
import { ConnectSheet } from "./ConnectSheet";
import { ManageSheet } from "./ManageSheet";

/**
 * The in-app browser. The bar is the wallet: back, the address, and whether this
 * site can see me. Everything under it is the site, and looks different on purpose.
 */
export function SiteScreen() {
  const params = useSearchParams();
  const url = params.get("url");
  const site = siteById(params.get("id")) ?? (url ? findSite(url) : undefined);
  const host = site?.host ?? (url ? cleanHost(url) : "");
  return <Browser key={host} site={site} host={host} />;
}

function Browser({ site, host }: { site?: Site; host: string }) {
  const router = useRouter();
  const back = useBack();
  const condition = useAppStore((s) => s.condition);
  const hydrated = useAppStore((s) => s.hydrated);
  const access = usePersona((p) => p.sites.find((x) => x.siteId === site?.id && !!site));
  const [typed, setTyped] = useState(host);
  const [sheet, setSheet] = useState<"connect" | "manage" | null>(null);
  const [then, setThen] = useState<string | null>(null);
  const [said, setSaid] = useState("");

  const go = (e: FormEvent) => {
    e.preventDefault();
    const known = findSite(typed);
    if (known) router.push(`/site?id=${known.id}`);
    else if (cleanHost(typed)) router.push(`/site?url=${encodeURIComponent(cleanHost(typed))}`);
  };
  /** Connect first when the site needs to, then carry on. */
  const open = (href: string) => {
    if (access) return router.push(href);
    setThen(href);
    setSheet("connect");
  };

  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 border-b border-border bg-bg px-2 pt-[max(env(safe-area-inset-top),12px)] pb-2 sm:pt-4">
        <div className="flex items-center gap-1">
          <IconButton label="Back" onClick={back}>
            <ArrowLeftIcon size={20} />
          </IconButton>
          <form onSubmit={go} aria-label="Browser" className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-pill border border-border bg-raised px-3 focus-within:border-accent">
            <GlobeIcon size={16} className="shrink-0 text-muted" />
            <input value={typed} onChange={(e) => setTyped(e.target.value)} aria-label="Web address" autoComplete="off" autoCapitalize="none" enterKeyHint="go" className="min-w-0 flex-1 bg-transparent text-sm text-fg focus:outline-none" />
          </form>
          <Link href="/explore?room=visit" aria-label="All sites" className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-secondary hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-accent">
            <HomeIcon size={20} />
          </Link>
        </div>
        {site && (
          <div className="mt-1 flex items-center gap-2 px-2 text-sm">
            <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${access ? (access.canSpend ? "bg-warning" : "bg-gain") : "bg-muted"}`} />
            <span className="min-w-0 flex-1 leading-snug text-secondary">{access ? access.access : "Not connected. It can't see your wallet"}</span>
            <button type="button" onClick={() => setSheet(access ? "manage" : "connect")} className="min-h-[44px] px-2 font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
              {access ? "Change" : "Connect"}
            </button>
          </div>
        )}
      </header>

      <div className="px-4 empty:hidden [&>*]:my-3">
        <ConditionBanner />
        {said && (
          <p role="status" className="text-sm text-secondary">
            {said}
          </p>
        )}
      </div>

      {condition === "error" ? (
        <main className="p-4">
          <LoadError what="this site" />
        </main>
      ) : condition === "loading" || !hydrated ? (
        <main aria-busy="true" aria-label="Loading" className="space-y-2 p-4">
          <SkeletonRow />
          <SkeletonRow />
        </main>
      ) : condition === "offline" ? (
        <main className="p-4">
          <div className="rounded-card border border-border bg-surface p-6 text-center">
            <h1 className="font-display text-lg font-semibold">This site needs a connection</h1>
            <p className="mt-1 text-sm text-secondary">Your wallet still opens offline. Sites don&apos;t.</p>
          </div>
        </main>
      ) : site ? (
        <Page site={site} onOpen={open} />
      ) : (
        <main className="flex flex-1 flex-col items-center gap-3 bg-[#f3f3f1] px-6 py-16 text-center text-[#26302f]">
          <h1 className="font-display text-2xl font-semibold">Nothing here</h1>
          <p className="max-w-[260px] break-words text-sm text-[#4a5a58]">{host ? `${host} didn't answer.` : "No address yet."} The sample browser only has made-up sites. Your wallet stayed hidden.</p>
          <Link href="/explore?room=visit" className={siteBtn}>
            Find a site
          </Link>
        </main>
      )}

      {site && (
        <>
          <ConnectSheet
            site={site}
            open={sheet === "connect"}
            onClose={() => setSheet(null)}
            onConnected={() => (then ? router.push(then) : setSaid(`${site.name} is connected.`))}
          />
          <ManageSheet site={site} open={sheet === "manage"} onClose={() => setSheet(null)} onRemoved={setSaid} />
        </>
      )}
    </div>
  );
}

// ---------- The sites themselves. All made up. ----------

const siteBtn = "flex min-h-[48px] items-center justify-center rounded-full bg-[#1f4a4f] px-6 text-sm font-semibold text-white hover:bg-[#173a3e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1f4a4f]";

const COPY: Record<string, { title: string; bg: string }> = {
  pond: { title: "Swap at the best price in the pond", bg: "bg-[#e6f0ec]" },
  harbor: { title: "Lend what you're not using", bg: "bg-[#e8edf4]" },
  townhall: { title: "Open votes", bg: "bg-[#f4eee4]" },
  easel: { title: "New this week", bg: "bg-[#f3ecf1]" },
  tide: { title: "Prints from people who live by the sea", bg: "bg-[#f6f1e7]" },
};

function Page({ site, onOpen }: { site: Site; onOpen: (href: string) => void }) {
  const c = COPY[site.id];
  const art = site.id === "easel" ? ART : site.id === SHOP.id ? PRINTS : [];
  const box = "rounded-xl bg-white p-4";
  const big = `mt-6 w-full ${siteBtn}`;
  return (
    <main className={`flex-1 px-5 py-6 text-[#22302f] ${c.bg}`}>
      <p className="font-display text-sm font-semibold">{site.name}</p>
      <h1 className="mt-4 font-display text-2xl font-semibold leading-tight">{c.title}</h1>
      <p className="mt-2 text-sm text-[#4a5a58]">{site.what}.</p>

      {site.id === "pond" && (
        <>
          <div className={`mt-6 text-sm ${box}`}>
            <p className="font-medium">How it works</p>
            <p className="mt-1 text-[#4a5a58]">Pick two tokens. Your wallet shows the price and the fee, and asks before anything moves.</p>
          </div>
          <button type="button" onClick={() => onOpen("/swap")} className={big}>
            Start a swap
          </button>
        </>
      )}

      {site.id === "harbor" && (
        <>
          <ul className="mt-6 space-y-2">
            {[
              { symbol: "usdc", ticker: "USDC", rate: "3.9%" },
              { symbol: "dai", ticker: "DAI", rate: "3.6%" },
              { symbol: "op", ticker: "OP", rate: "1.8%" },
            ].map((t) => (
              <li key={t.symbol} className={`flex items-center gap-3 ${box}`}>
                <span className="flex-1">
                  <span className="block font-medium">{t.ticker}</span>
                  <span className="block text-sm text-[#4a5a58]">{t.rate} a year today. It changes daily.</span>
                </span>
                <button type="button" aria-label={`Lend ${t.ticker}`} onClick={() => onOpen(`/lend?token=${t.symbol}`)} className={siteBtn}>
                  Lend
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-[#4a5a58]">If a borrower or the site fails, you could lose what you lent.</p>
        </>
      )}

      {site.id === "townhall" && (
        <>
          <ul className="mt-6 space-y-2">
            {PROPOSALS.op.map((p) => (
              <li key={p.id} className={box}>
                <p className="font-medium">{p.title}</p>
                <p className="mt-1 text-sm text-[#4a5a58]">
                  {p.forPct}% for so far. {p.ends}.
                </p>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => onOpen("/vote?token=op")} className={big}>
            Vote with OP
          </button>
        </>
      )}

      {art.length > 0 && (
        <ul className="mt-6 space-y-3">
          {art.map((a) => (
            <li key={a.id} className={`flex items-center gap-4 ${box}`}>
              <span aria-hidden className="h-24 w-20 shrink-0 rounded-lg" style={{ background: a.art }} />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">{a.name}</span>
                <span className="block text-sm text-[#4a5a58]">{a.by}</span>
                <button type="button" aria-label={`Buy ${a.name} for $${a.usd}`} onClick={() => onOpen(`/checkout?item=${a.id}`)} className={`mt-2 ${siteBtn}`}>
                  Buy · ${a.usd}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 text-xs text-[#4a5a58]">A made-up site, for this demo only.</p>
    </main>
  );
}
