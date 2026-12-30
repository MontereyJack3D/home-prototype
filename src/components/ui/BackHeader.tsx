"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon } from "@/components/icons";
import { IconButton } from "@/components/ui/IconButton";

/** Go back where the user came from; Home when the page was opened directly. */
export function useBack() {
  const router = useRouter();
  return () => {
    if (window.history.length > 1) router.back();
    else router.push("/home");
  };
}

/** Top bar for flows that can be opened from several places: back returns to wherever you were. */
export function BackHeader({
  title,
  subtitle,
  right,
  center = false,
  onBack,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  center?: boolean;
  /** For a step inside a flow. Defaults to going back in history. */
  onBack?: () => void;
}) {
  const back = useBack();
  return (
    <header className="sticky top-0 z-10 flex min-h-[60px] items-center gap-1 bg-bg px-2 pt-[max(env(safe-area-inset-top),12px)] pb-2 sm:pt-4">
      <IconButton label="Back" onClick={onBack ?? back}>
        <ArrowLeftIcon size={20} />
      </IconButton>
      <div className={`min-w-0 flex-1 ${center ? "text-center" : ""}`}>
        {title && <h1 className="truncate font-display text-lg font-semibold leading-tight">{title}</h1>}
        {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
      </div>
      {right ?? (center ? <span aria-hidden className="w-[44px]" /> : null)}
    </header>
  );
}
