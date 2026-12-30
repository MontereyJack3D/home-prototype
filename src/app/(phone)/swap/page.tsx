import { Suspense } from "react";
import { SwapFlow } from "@/components/swap/SwapFlow";

/** Swap: /swap?from=op&to=eth. The same token on both sides moves it between networks. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <SwapFlow />
    </Suspense>
  );
}
