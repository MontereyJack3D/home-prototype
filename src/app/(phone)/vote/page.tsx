import { Suspense } from "react";
import { VoteFlow } from "@/components/earn/VoteFlow";

/** Vote with a governance token: /vote?token=op */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <VoteFlow />
    </Suspense>
  );
}
