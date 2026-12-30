import { Suspense } from "react";
import { TraderScreen } from "@/components/follow/TraderScreen";

/** One trader: /trader?id=rio */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <TraderScreen />
    </Suspense>
  );
}
