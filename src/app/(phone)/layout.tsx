import type { ReactNode } from "react";
import { PhoneFrame } from "@/components/shell/PhoneFrame";
import { LazyDemoControls } from "@/components/shell/LazyDemoControls";
import { StoreHydrator } from "@/components/shell/StoreHydrator";
import { PendingTxDriver } from "@/components/shell/PendingTxDriver";

/** Every prototype screen: inside the phone frame, with demo controls beside it. */
export default function PhoneLayout({
  children,
  sheet,
}: {
  children: ReactNode;
  sheet: ReactNode;
}) {
  return (
    <>
      <PhoneFrame sheet={sheet}>{children}</PhoneFrame>
      <LazyDemoControls />
      <StoreHydrator />
      <PendingTxDriver />
    </>
  );
}
