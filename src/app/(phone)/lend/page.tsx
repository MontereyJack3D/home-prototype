import { Suspense } from "react";
import { EarnFlow } from "@/components/earn/EarnFlow";

/** /lend?token=op. Add out=1 to take it back. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <EarnFlow kind="lend" />
    </Suspense>
  );
}
