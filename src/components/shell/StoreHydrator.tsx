"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";

/**
 * Loads saved demo state from localStorage once the app has mounted.
 * A link can pick the bar: /home?nav=proposed or /home?nav=current.
 */
export function StoreHydrator() {
  useEffect(() => {
    void Promise.resolve(useAppStore.persist.rehydrate()).then(() => {
      const nav = new URLSearchParams(window.location.search).get("nav");
      if (nav === "proposed" || nav === "current") useAppStore.getState().setNavVersion(nav);
    });
  }, []);
  return null;
}
