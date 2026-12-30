"use client";

import { createPortal } from "react-dom";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { CloseIcon } from "@/components/icons";

export type BottomSheetProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Always full height, so it does not jump as its contents change. */
  tall?: boolean;
  /** Max height as a share of the container. */
  maxHeight?: string;
  /**
   * Render into the phone frame instead of in place. Use when the sheet is opened
   * from inside scrolling content, so it covers the screen rather than scrolling away.
   */
  inPhoneFrame?: boolean;
};

const CLOSE_DISTANCE = 120; // px dragged down
const CLOSE_VELOCITY = 0.6; // px per ms

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Bottom sheet with a drag handle, swipe down to close, Escape to close and a focus trap.
 * Positions against its nearest positioned ancestor (the phone frame), not the window.
 * Focus moves into the sheet on open (to [data-sheet-focus] if there is one) and returns to the opener on close.
 */
export function BottomSheet({
  open,
  onClose,
  title,
  children,
  tall = false,
  maxHeight = "88%",
  inPhoneFrame = false,
}: BottomSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const drag = useRef<{ startY: number; startT: number; moved: number } | null>(null);
  const closing = useRef(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  const close = () => {
    if (closing.current) return; // drag release and click can both fire
    closing.current = true;
    onClose();
  };

  // Escape closes even if focus has fallen out of the sheet (e.g. the focused button was removed).
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (panelRef.current?.contains(document.activeElement)) return; // handled by onKeyDown
      if (closing.current) return;
      closing.current = true;
      onCloseRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Focus in on open, back to the opener on close.
  useEffect(() => {
    if (!open) return;
    closing.current = false;
    const opener = document.activeElement as HTMLElement | null;
    (panelRef.current?.querySelector<HTMLElement>("[data-sheet-focus]") ?? panelRef.current)?.focus({ preventScroll: true });
    return () => opener?.focus?.({ preventScroll: true });
  }, [open]);

  if (!open) return null;

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;
    const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (items.length === 0) {
      e.preventDefault();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === panelRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("[data-no-drag]")) return;
    drag.current = { startY: e.clientY, startT: performance.now(), moved: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dy = Math.max(0, e.clientY - drag.current.startY);
    drag.current.moved = dy;
    setDragY(dy);
  };
  const onPointerUp = () => {
    const d = drag.current;
    setDragging(false);
    setDragY(0);
    if (!d) return;
    const velocity = d.moved / Math.max(1, performance.now() - d.startT);
    if (d.moved > CLOSE_DISTANCE || (d.moved > 24 && velocity > CLOSE_VELOCITY)) close();
    // Keep drag info until the click event, so a drag is not also read as a tap.
    setTimeout(() => (drag.current = null), 0);
  };

  const target = inPhoneFrame ? document.querySelector("[data-phone-frame]") : null;

  const sheet = (
    <div className="absolute inset-0 z-50 flex flex-col justify-end">
      <div
        aria-hidden
        onClick={close}
        className="absolute inset-0 animate-fade-in bg-black/60 motion-reduce:animate-none"
        style={{ opacity: dragY ? Math.max(0.2, 1 - dragY / 400) : undefined }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className={`relative flex flex-col rounded-t-[28px] border-t border-border bg-surface shadow-[0_-12px_40px_rgba(0,0,0,0.5)] outline-none animate-sheet-in motion-reduce:animate-none ${
          dragging ? "" : "transition-transform duration-200 ease-out"
        }`}
        style={{ maxHeight, height: tall ? maxHeight : undefined, transform: dragY ? `translateY(${dragY}px)` : undefined }}
      >
        {/* Drag zone: handle and title row. touch-action none so the page does not scroll. */}
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="cursor-grab touch-none select-none active:cursor-grabbing"
        >
          <button
            type="button"
            onClick={() => {
              if ((drag.current?.moved ?? 0) < 5) close();
            }}
            aria-label="Close. You can also drag down."
            className="flex h-6 w-full items-center justify-center pt-2"
          >
            <span aria-hidden className="h-1 w-10 rounded-full bg-border" />
          </button>
          <div className="flex items-center justify-between pl-5 pr-2">
            <h2 id={titleId} className="font-display text-lg font-semibold">
              {title}
            </h2>
            <button
              type="button"
              data-no-drag
              onClick={close}
              aria-label="Close"
              className="flex h-[44px] w-[44px] items-center justify-center rounded-full text-secondary hover:bg-raised hover:text-fg focus-visible:outline-2 focus-visible:outline-accent"
            >
              <CloseIcon size={20} />
            </button>
          </div>
        </div>
        <div className="no-scrollbar overflow-y-auto overscroll-contain px-4 pb-[max(env(safe-area-inset-bottom),24px)]">
          {children}
        </div>
      </div>
    </div>
  );

  return target ? createPortal(sheet, target) : sheet;
}
