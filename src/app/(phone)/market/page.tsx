import { Suspense } from "react";
import { MarketScreen } from "@/components/predict/MarketScreen";

/** One prediction market: /market?id=m-49ers */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <MarketScreen />
    </Suspense>
  );
}
