"use client";

import type { ReactNode } from "react";
import { useAppStore } from "@/lib/store";

/**
 * Something that depends on which bottom bar is picked. Until saved state has loaded, both are in
 * the page and CSS shows the right one (see NavScript), so the wrong bar never flashes.
 */
export function ByNav({ current = null, proposed = null }: { current?: ReactNode; proposed?: ReactNode }) {
  const hydrated = useAppStore((s) => s.hydrated);
  const nav = useAppStore((s) => s.navVersion);
  if (hydrated) return nav === "proposed" ? proposed : current;
  return (
    <>
      {current && <div className="only-current">{current}</div>}
      {proposed && <div className="only-proposed">{proposed}</div>}
    </>
  );
}
