"use client";

import type { ReactNode } from "react";
import { ArrowLeftIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/IconButton";

/** Top bar for secondary screens: back to Home plus a title. */
export function ScreenHeader({ title }: { title: string }) {
  return (
    <header className="sticky top-0 z-10 flex items-center gap-1 bg-bg/90 px-2 pt-[max(env(safe-area-inset-top),12px)] pb-2 backdrop-blur sm:pt-4">
      <IconButton label="Back to Home" href="/home">
        <ArrowLeftIcon size={20} />
      </IconButton>
      <h1 className="font-display text-lg font-semibold">{title}</h1>
    </header>
  );
}

export function Placeholder({ children }: { children: ReactNode }) {
  return (
    <main className="px-4 py-6">
      <div className="rounded-card border border-border bg-surface p-4 text-sm text-secondary">
        {children}
      </div>
    </main>
  );
}
