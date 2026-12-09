"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDownIcon, SpinnerIcon } from "@/components/icons";

const THRESHOLD = 64; // px of pull (after resistance) that triggers a refresh
const MAX = 96;
const RESISTANCE = 0.5;

export type PullToRefreshProps = {
  onRefresh: () => void;
  refreshing?: boolean;
  children: ReactNode;
};

/**
 * Pull down from the top of the nearest [data-scroll] container to refresh.
 * Works with touch on a phone and with a mouse drag in the desktop phone frame.
 */
export function PullToRefresh({ onRefresh, refreshing = false, children }: PullToRefreshProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const onRefreshRef = useRef(onRefresh);
  const [pull, setPull] = useState(0);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    const root = rootRef.current;
    const scroller = root?.closest<HTMLElement>("[data-scroll]") ?? null;
    if (!root || !scroller) return;

    let startY: number | null = null;
    let current = 0;
    let moved = false;

    const begin = (y: number) => {
      if (scroller.scrollTop <= 0) {
        startY = y;
        moved = false;
      }
    };
    const move = (y: number, e: Event) => {
      if (startY === null) return;
      const dy = y - startY;
      if (dy <= 0) {
        if (current !== 0) setPull((current = 0));
        return;
      }
      if (dy > 6) {
        moved = true;
        if (e.cancelable) e.preventDefault(); // stop the page from scrolling while pulling
      }
      current = Math.min(MAX, dy * RESISTANCE);
      setPull(current);
    };
    const end = () => {
      if (startY === null) return;
      startY = null;
      if (current >= THRESHOLD) onRefreshRef.current();
      current = 0;
      setPull(0);
      if (moved) {
        // A mouse drag ends with a click on whatever was under it. Swallow that one click.
        const swallow = (ev: MouseEvent) => {
          ev.stopPropagation();
          ev.preventDefault();
        };
        window.addEventListener("click", swallow, { capture: true, once: true });
        setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
      }
    };

    const onTouchStart = (e: TouchEvent) => begin(e.touches[0].clientY);
    const onTouchMove = (e: TouchEvent) => move(e.touches[0].clientY, e);
    const onMouseDown = (e: MouseEvent) => e.button === 0 && begin(e.clientY);
    const onMouseMove = (e: MouseEvent) => move(e.clientY, e);

    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchmove", onTouchMove, { passive: false });
    root.addEventListener("touchend", end);
    root.addEventListener("touchcancel", end);
    root.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", end);
    return () => {
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchmove", onTouchMove);
      root.removeEventListener("touchend", end);
      root.removeEventListener("touchcancel", end);
      root.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", end);
    };
  }, []);

  const height = refreshing ? 48 : pull;
  const ready = pull >= THRESHOLD;

  return (
    <div ref={rootRef} className={pull > 0 ? "select-none" : undefined}>
      <div
        aria-live="polite"
        className={`flex items-end justify-center overflow-hidden text-xs text-muted ${
          pull > 0 ? "" : "transition-[height] duration-200 ease-out"
        }`}
        style={{ height }}
      >
        {height > 0 && (
          <span className="flex items-center gap-2 pb-3">
            {refreshing ? (
              <>
                <SpinnerIcon size={14} className="animate-spin text-accent" />
                Updating balances
              </>
            ) : (
              <>
                <ArrowDownIcon
                  size={14}
                  className={`transition-transform ${ready ? "rotate-180 text-accent" : ""}`}
                />
                {ready ? "Release to refresh" : "Pull to refresh"}
              </>
            )}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
