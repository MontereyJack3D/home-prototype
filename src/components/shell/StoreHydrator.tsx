"use client";

import { useEffect } from "react";
import { isCondition } from "@/lib/condition";
import { useAppStore } from "@/lib/store";

/**
 * Loads saved demo state from localStorage once the app has mounted.
 * A link can set the demo up: ?nav=proposed, ?user=trader, ?day=attention, ?device=extension and ?condition=offline,
 * alone or together, on any screen.
 */
export function StoreHydrator() {
  useEffect(() => {
    void Promise.resolve(useAppStore.persist.rehydrate()).then(() => {
      const params = new URLSearchParams(window.location.search);
      const user = params.get("user");
      if (user === "new" || user === "holder" || user === "trader") useAppStore.getState().setUserState(user);
      const day = params.get("day");
      // Only when it differs, so reloading the link keeps what was done since.
      if ((day === "steady" || day === "attention") && useAppStore.getState().personas.trader.day !== day) useAppStore.getState().setTraderDay(day);
      const condition = params.get("condition");
      if (isCondition(condition)) useAppStore.getState().setCondition(condition);
      const device = params.get("device");
      if (device === "mobile" || device === "extension") useAppStore.getState().setDevice(device);
      const nav = params.get("nav");
      if (nav === "proposed" || nav === "current") useAppStore.getState().setNavVersion(nav);
    });
  }, []);
  return null;
}
