import { Suspense } from "react";
import { PositionScreen } from "@/components/perps/PositionScreen";

/** One perps position: /position?id=perp-eth. Without an id, the perps account. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <PositionScreen />
    </Suspense>
  );
}
