"use client";

import { useEffect, useRef, useState } from "react";
import { useAppStore } from "@/lib/store";
import { primaryCls, secondaryCls } from "@/components/flow/kit";
import { ShieldIcon } from "@/components/icons";

const DIGITS = 4;

/** Covers everything in the frame. A sample lock: any 4 digits open it. */
export function LockScreen() {
  const setLocked = useAppStore((s) => s.setLocked);
  const extension = useAppStore((s) => s.device === "extension");
  const face = useAppStore((s) => s.settings.faceUnlock) && !extension;
  const [typing, setTyping] = useState(!face);
  const [code, setCode] = useState("");
  const [looking, setLooking] = useState(false);
  const first = useRef<HTMLDivElement>(null);
  useEffect(() => first.current?.focus(), []);
  useEffect(() => {
    if (!looking && code.length < DIGITS) return;
    const id = setTimeout(() => setLocked(false), looking ? 700 : 150);
    return () => clearTimeout(id);
  }, [looking, code, setLocked]);

  return (
    <div ref={first} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Wallet locked" className="absolute inset-0 z-[60] flex flex-col items-center justify-center gap-6 bg-bg p-6 text-center outline-none">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-raised text-accent">
        <ShieldIcon size={28} />
      </span>
      <div>
        <h1 className="font-display text-2xl font-semibold">Locked</h1>
        <p role="status" className="mt-1 text-sm text-secondary">
          {looking ? "Looking for your face" : typing ? "This is a demo, so any 4 digits work. Don't use your real passcode." : "Your assets are safe."}
        </p>
      </div>
      {typing ? (
        <>
          <label className="block">
            <span className="sr-only">Passcode, any 4 digits</span>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, DIGITS))}
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              placeholder="0000"
              className="min-h-[56px] w-40 rounded-card border border-border bg-raised text-center font-display text-2xl tracking-[0.4em] placeholder:text-muted focus:border-accent focus:outline-none"
            />
          </label>
          {face && (
            <button type="button" onClick={() => setTyping(false)} className="min-h-[44px] px-3 text-sm font-medium text-accent focus-visible:outline-2 focus-visible:outline-accent">
              Use face unlock
            </button>
          )}
        </>
      ) : (
        <div className="flex w-full max-w-[280px] flex-col gap-2">
          <button type="button" disabled={looking} onClick={() => setLooking(true)} className={primaryCls}>
            {looking ? "Unlocking" : "Unlock with your face"}
          </button>
          <button type="button" disabled={looking} onClick={() => setTyping(true)} className={secondaryCls}>
            Use passcode
          </button>
        </div>
      )}
    </div>
  );
}

const MINUTES = { now: 0, "5": 5, "30": 30 };

/** Locks when the person comes back after being away longer than they allow. */
export function useAutoLock() {
  useEffect(() => {
    let left = 0;
    const onChange = () => {
      if (document.hidden) left = Date.now();
      else if (left && Date.now() - left >= MINUTES[useAppStore.getState().settings.lockAfter] * 60_000) useAppStore.getState().setLocked(true);
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
}
