import { Suspense } from "react";
import { BatchSellFlow } from "@/components/sell/BatchSellFlow";

/** Turn several tokens under $1 into one. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <BatchSellFlow />
    </Suspense>
  );
}
