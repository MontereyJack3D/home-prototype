"use client";

import type { ReactNode } from "react";
import { FakeSite } from "@/components/extension/FakeSite";
import { SiteBar } from "@/components/extension/SiteBar";
import { LockScreen, useAutoLock } from "@/components/shell/LockScreen";
import { useAppStore } from "@/lib/store";

const FRAME = {
  // Desktop (sm and up): a centered 390x844 phone. Real phone (below sm): full screen, no frame.
  mobile: "h-dvh w-full sm:h-[min(844px,calc(100dvh-64px))] sm:w-[390px] sm:rounded-[48px] sm:border sm:border-border sm:shadow-[0_0_0_10px_#0b0c0f,0_30px_80px_rgba(0,0,0,0.6)]",
  // Hangs from the browser bar, top right of the page behind it.
  extension: "mt-12 mr-3 h-[min(600px,calc(100dvh-60px))] w-[min(380px,calc(100%-24px))] self-start rounded-b-2xl rounded-tl-2xl border border-border shadow-[0_24px_60px_rgba(0,0,0,0.45)]",
  full: "h-dvh w-full max-w-[640px] sm:border-x sm:border-border",
};

/**
 * The device around every screen: a phone, or an extension panel over a site.
 *
 * Everything inside positions against the frame (absolute, not fixed),
 * so sheets and the bottom nav stay inside it.
 */
export function PhoneFrame({ children, sheet }: { children: ReactNode; sheet?: ReactNode }) {
  const extension = useAppStore((s) => s.device === "extension");
  const full = useAppStore((s) => s.extensionFull);
  const locked = useAppStore((s) => s.locked);
  useAutoLock();
  const look = !extension ? "mobile" : full ? "full" : "extension";
  const outer = {
    mobile: "sm:items-center sm:justify-center sm:py-8",
    extension: "justify-end",
    full: "justify-center",
  }[look];
  return (
    <div className={`relative flex min-h-dvh w-full lg:pr-[320px] ${outer}`}>
      {look === "extension" && <FakeSite />}
      <div className={`relative overflow-hidden bg-bg ${FRAME[look]}`} data-phone-frame>
        {extension && <SiteBar />}
        <div data-scroll inert={locked} className={`no-scrollbar absolute inset-x-0 bottom-0 overflow-y-auto overscroll-contain ${extension ? "top-[52px]" : "top-0"}`}>
          {children}
        </div>
        {!locked && sheet}
        {locked && <LockScreen />}
      </div>
    </div>
  );
}
