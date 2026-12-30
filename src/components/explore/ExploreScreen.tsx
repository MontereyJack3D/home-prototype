"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BottomNav } from "@/components/BottomNav";
import { ConditionBanner, LoadError } from "@/components/ConditionNotice";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { Skeleton, SkeletonRow } from "@/components/ui/Skeleton";
import { isRoom, JOBS, ROOMS, TRADE_KINDS, type RoomId } from "@/data/explore";
import { usePortfolio, type Portfolio } from "@/lib/balanceService";
import { useAppStore } from "@/lib/store";
import { openTopResult, SearchResults } from "@/components/search/SearchResults";
import { ByNav } from "@/components/ui/ByNav";
import { ForYou } from "./ForYou";
import { FollowRoom } from "./FollowRoom";
import { PredictRoom } from "./PredictRoom";
import { TradeRoom } from "./TradeRoom";
import { VisitRoom } from "./VisitRoom";

export type DoneLink = { label: string; href: string };
export type Done = (msg: string, link?: DoneLink) => void;

/**
 * Explore: things I could own or use. Things I already own stay on Home.
 *
 * Four rooms named for what you do there, in a fixed order, plus For you. The
 * room is in the address, so a Home button, a suggestion or a link can open one
 * and Back works. With the current bar, Follow stays out because Social is its own tab.
 */
export function ExploreScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const hydrated = useAppStore((s) => s.hydrated);
  const proposed = useAppStore((s) => s.navVersion === "proposed");
  const condition = useAppStore((s) => s.condition);
  const { data } = usePortfolio();
  const [query, setQuery] = useState<string | null>(null);
  // Kept with the address it was shown on, so it never follows the person to another screen.
  const [shown, setShown] = useState<{ msg: string; at: string; link?: DoneLink } | null>(null);
  const at = params.toString();
  const notice = shown?.at === at ? shown.msg : null;
  const noticeLink = notice ? shown?.link : undefined;

  const asked = params.get("room");
  const room: RoomId = isRoom(asked) ? asked : "foryou";
  const rooms = ROOMS.filter((r) => !hydrated || proposed || r.id !== "follow" || room === "follow");
  const searching = query !== null;

  const go = (id: RoomId) => {
    setShown(null);
    router.push(id === "foryou" ? "/explore" : `/explore?room=${id}`, { scroll: false });
  };
  const say = (msg: string, link?: DoneLink) => setShown({ msg, at, link });

  return (
    <div data-search className="flex min-h-full flex-col">
      <ByNav
        current={<ScreenHeader title="Explore" />}
        proposed={
        <header className="flex min-h-[60px] items-center bg-bg px-4 pt-[max(env(safe-area-inset-top),12px)] pb-1 sm:pt-4">
          <h1 className="font-display text-2xl font-semibold">Explore</h1>
        </header>
        }
      />

      <div className={`sticky z-10 bg-bg px-4 pb-2 pt-1 ${proposed ? "top-0" : "top-[60px]"}`}>
        <div className="flex items-center gap-2">
          <label className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2 rounded-pill border border-border bg-raised px-4 focus-within:border-accent">
            <SearchIcon size={18} className="shrink-0 text-muted" />
            <input
              type="search"
              value={query ?? ""}
              onFocus={() => setQuery((q) => q ?? "")}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing && query?.trim()) openTopResult(e.currentTarget, query);
              }}
              aria-label="Search or do anything"
              placeholder="Search or do anything"
              autoComplete="off"
              enterKeyHint="search"
              className="min-w-0 flex-1 bg-transparent text-fg placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
          </label>
          {searching && (
            <button
              type="button"
              onClick={() => setQuery(null)}
              aria-label="Close search"
              className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-secondary hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
            >
              <CloseIcon size={18} />
            </button>
          )}
        </div>
        {!searching && (
          <nav aria-label="Explore rooms" className="mt-2 flex justify-between border-b border-border">
            {rooms.map((r) => {
              const on = r.id === room;
              return (
                // Follow is only a room with the proposed bar.
                <div key={r.id} className={!hydrated && r.id === "follow" && !on ? "only-proposed" : "contents"}>
                <button
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => go(r.id)}
                  className={`-mb-px min-h-[44px] border-b-2 px-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-accent ${
                    on ? "border-accent text-fg" : "border-transparent text-muted hover:text-secondary"
                  }`}
                >
                  {r.label}
                </button>
                </div>
              );
            })}
          </nav>
        )}
      </div>

      <main className="flex flex-1 flex-col gap-4 px-4 pb-6 pt-3">
        {searching ? (
          <SearchResults query={query} onTry={proposed ? undefined : setQuery} onLeave={() => setQuery(null)} />
        ) : condition === "error" ? (
          <LoadError what="Explore" />
        ) : !data || condition === "loading" ? (
          <LoadingExplore />
        ) : (
          <>
            <ConditionBanner />
            <Room key={`${room}-${params.toString()}-${data.userState}`} room={room} data={data} onDone={say} />
          </>
        )}
      </main>

      <div className="sticky bottom-0 z-20">
        <div role="status" className="px-4">
          {notice && (
            <div className="mb-2 flex items-center gap-2 rounded-card border border-border bg-raised py-1 pl-4 pr-1 text-sm shadow-lg">
              <span className="flex-1 py-2">{notice}</span>
              {noticeLink && (
                <Link href={noticeLink.href} className="flex min-h-[44px] items-center px-2 font-semibold text-accent focus-visible:outline-2 focus-visible:outline-accent">
                  {noticeLink.label}
                </Link>
              )}
              <button
                type="button"
                onClick={() => setShown(null)}
                aria-label="Close message"
                className="flex h-[44px] w-[44px] items-center justify-center text-muted hover:text-fg"
              >
                <CloseIcon size={16} />
              </button>
            </div>
          )}
        </div>
        <ByNav proposed={<BottomNav sticky={false} active="explore" version="proposed" />} />
      </div>
    </div>
  );
}

function Room({ room, data, onDone }: { room: RoomId; data: Portfolio; onDone: Done }) {
  const params = useSearchParams();
  const open = params.get("open");
  switch (room) {
    case "trade":
      return <TradeRoom data={data} openPerp={open} startKind={TRADE_KINDS.find((k) => k.id === params.get("kind"))?.id ?? "all"} startSide={params.get("side") === "short" ? "Short" : "Long"} />;
    case "predict":
      return <PredictRoom data={data} openId={open} />;
    case "follow":
      return <FollowRoom userState={data.userState} openId={open} onDone={onDone} />;
    case "visit":
      return <VisitRoom startJob={JOBS.find((j) => j.id === params.get("job"))?.id ?? null} onDone={onDone} />;
    default:
      return <ForYou data={data} withToken={params.get("with")} />;
  }
}

function LoadingExplore() {
  return (
    <section aria-busy="true" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-6 w-40" />
      <div className="grid grid-cols-4 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-[84px]" />
        ))}
      </div>
      <SkeletonRow />
      <SkeletonRow />
      <SkeletonRow />
    </section>
  );
}
