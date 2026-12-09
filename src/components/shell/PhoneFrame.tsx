import type { ReactNode } from "react";

/**
 * Desktop (sm and up): a centered 390x844 phone with rounded corners.
 * Real phone (below sm): full screen, no frame.
 *
 * Everything inside positions against the frame (absolute, not fixed),
 * so sheets and the bottom nav stay inside the phone on desktop.
 */
export function PhoneFrame({
  children,
  sheet,
}: {
  children: ReactNode;
  sheet?: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full sm:items-center sm:justify-center sm:py-8 lg:pr-[320px]">
      <div
        className="relative h-dvh w-full overflow-hidden bg-bg sm:h-[min(844px,calc(100dvh-64px))] sm:w-[390px] sm:rounded-[48px] sm:border sm:border-border sm:shadow-[0_0_0_10px_#0b0c0f,0_30px_80px_rgba(0,0,0,0.6)]"
        data-phone-frame
      >
        <div data-scroll className="no-scrollbar absolute inset-0 overflow-y-auto overscroll-contain">
          {children}
        </div>
        {sheet}
      </div>
    </div>
  );
}
