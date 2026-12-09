"use client";

import { useEffect } from "react";
import { useAppStore } from "@/lib/store";

/** Loads saved demo state from localStorage once the app has mounted. */
export function StoreHydrator() {
  useEffect(() => {
    useAppStore.persist.rehydrate();
  }, []);
  return null;
}
