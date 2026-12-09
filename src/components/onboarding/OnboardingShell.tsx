import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeftIcon } from "@/components/icons";

/** Frame for each first-move path: back to the New Home, step label, title. */
export function OnboardingShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-10 bg-bg/90 px-2 pt-[max(env(safe-area-inset-top),12px)] pb-2 backdrop-blur sm:pt-4">
        <Link
          href="/home"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-pill pl-2 pr-3 text-sm font-medium text-secondary hover:bg-raised hover:text-fg"
        >
          <ArrowLeftIcon size={18} />
          Back to Home
        </Link>
      </header>

      <main className="flex flex-1 flex-col gap-6 px-4 pb-10">
        <div>
          <div className="flex items-center gap-3">
            <div aria-hidden className="flex flex-1 gap-1">
              <span className="h-1 flex-1 rounded-full bg-gain" />
              <span className="h-1 flex-1 rounded-full bg-gain" />
              <span className="h-1 flex-1 rounded-full bg-accent" />
            </div>
            <p className="shrink-0 text-xs font-medium text-muted">Step 3 of 3 · first move</p>
          </div>
          <h1 className="mt-4 font-display text-2xl font-semibold">{title}</h1>
          <p className="mt-1 text-sm text-secondary">{intro}</p>
        </div>
        {children}
      </main>
    </div>
  );
}
