import { Suspense } from "react";
import { CopyReview } from "@/components/follow/CopyReview";

/** A copied trade, ready to review: /copy?trade=l1 */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <CopyReview />
    </Suspense>
  );
}
