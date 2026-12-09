"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";

// Demo controls only show at 1024px and up. Phones never download them.
const DemoControls = dynamic(() => import("@/components/shell/DemoControls").then((m) => m.DemoControls), {
  ssr: false,
});

const QUERY = "(min-width: 1024px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

export function LazyDemoControls() {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
  return wide ? <DemoControls /> : null;
}
