"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { usePortfolio } from "@/lib/balanceService";
import { useAppStore } from "@/lib/store";
import { ConditionBanner, LoadError } from "@/components/ConditionNotice";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { SkeletonRow } from "@/components/ui/Skeleton";
import type { DoneLink } from "./ExploreScreen";
import { FollowRoom } from "./FollowRoom";

/** The Follow room, as the current bar's Social tab. */
export function SocialScreen() {
  const open = useSearchParams().get("open");
  const condition = useAppStore((s) => s.condition);
  const { data } = usePortfolio();
  const [notice, setNotice] = useState<{ msg: string; link?: DoneLink } | null>(null);
  return (
    <div className="flex min-h-full flex-col">
      <ScreenHeader title="Social" />
      <main className="flex flex-1 flex-col gap-4 px-4 pb-6 pt-1">
        {condition === "error" ? (
          <LoadError what="traders" />
        ) : !data || condition === "loading" ? (
          <section aria-busy="true" aria-label="Loading" className="space-y-2">
            <SkeletonRow />
            <SkeletonRow />
            <SkeletonRow />
          </section>
        ) : (
          <>
            <ConditionBanner />
            <FollowRoom key={`${data.userState}-${open}`} userState={data.userState} openId={open} onDone={(msg, link) => setNotice({ msg, link })} />
          </>
        )}
      </main>
      <div role="status" className="sticky bottom-0 z-20 px-4">
        {notice && (
          <div className="mb-3 flex items-center gap-2 rounded-card border border-border bg-raised py-1 pl-4 pr-2 text-sm shadow-lg">
            <span className="flex-1 py-2">{notice.msg}</span>
            {notice.link && (
              <Link href={notice.link.href} className="flex min-h-[44px] items-center px-2 font-semibold text-accent focus-visible:outline-2 focus-visible:outline-accent">
                {notice.link.label}
              </Link>
            )}
            <button type="button" onClick={() => setNotice(null)} className="min-h-[44px] px-2 font-medium text-secondary focus-visible:outline-2 focus-visible:outline-accent">
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
