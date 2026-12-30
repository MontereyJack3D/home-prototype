import { Suspense } from "react";
import { EarnFlow } from "@/components/earn/EarnFlow";

/** /stake. Add out=1 to take it back. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <EarnFlow kind="stake" />
    </Suspense>
  );
}
