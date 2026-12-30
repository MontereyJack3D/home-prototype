"use client";

import type { ReactNode } from "react";
import { SearchIcon } from "@/components/icons";
import { BottomNav } from "@/components/BottomNav";
import { ScreenHeader } from "@/components/ui/ScreenHeader";
import { ByNav } from "@/components/ui/ByNav";
import { IconButton } from "@/components/ui/IconButton";

/**
 * A screen that is a tab in the proposed bar. There it keeps the bar on screen, has search at the top and no back arrow.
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
  return (
    <div className="flex min-h-full flex-col">
      <ByNav
        current={<ScreenHeader title={title} />}
        proposed={
          <header className="sticky top-0 z-10 flex min-h-[60px] items-center justify-between bg-bg pl-4 pr-2 pt-[max(env(safe-area-inset-top),12px)] pb-2 sm:pt-4">
            <h1 className="font-display text-xl font-semibold">{proposedTitle}</h1>
            {/* Pulled in so a 44px target does not make the header taller. */}
            <div className="-my-2">
              <IconButton label="Search or do anything" href="/search">
                <SearchIcon />
              </IconButton>
            </div>
          </header>
        }
      />
      {children}
      <ByNav
        proposed={
          <>
            {proposedNote && <p className="px-5 text-sm text-muted">{proposedNote}</p>}
            <div className="flex-1" />
            <BottomNav version="proposed" />
          </>
        }
      />
    </div>
  );
}
