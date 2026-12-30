import { Suspense } from "react";
import { SellFlow } from "@/components/sell/SellFlow";

/** Sell for cash, to a bank or card. /sell?token=eth starts on that token. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <SellFlow />
    </Suspense>
  );
}
