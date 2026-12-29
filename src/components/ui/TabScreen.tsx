"use client";

import type { ReactNode } from "react";
import { BottomNav } from "@/components/BottomNav";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { useAppStore } from "@/lib/store";

/**
 * A screen that is a tab in the proposed bar. There it keeps the bar on screen and has no back arrow.
 * With the current bar it stays as it was: a secondary screen with a back arrow.
 */
export function TabScreen({
  title,
  proposedTitle = title,
  proposedNote,
  children,
}: {
  title: string;
  proposedTitle?: string;
  /** Extra line that only makes sense with the proposed bar. */
  proposedNote?: string;
  children: ReactNode;
}) {
  const proposed = useAppStore((s) => s.navVersion === "proposed");
  if (!proposed)
    return (
      <>
        <ScreenHeader title={title} />
        {children}
      </>
    );
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 flex min-h-[60px] items-center bg-bg px-4 pt-[max(env(safe-area-inset-top),12px)] pb-2 sm:pt-4">
        <h1 className="font-display text-xl font-semibold">{proposedTitle}</h1>
      </header>
      {children}
      {proposedNote && <p className="px-5 text-sm text-muted">{proposedNote}</p>}
      <div className="flex-1" />
      <BottomNav />
    </div>
  );
}
