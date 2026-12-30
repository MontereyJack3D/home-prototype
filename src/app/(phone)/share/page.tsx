import { Suspense } from "react";
import { ShareSetup } from "@/components/follow/ShareSetup";

/** Choose what other people see when you share your trades. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <ShareSetup />
    </Suspense>
  );
}
