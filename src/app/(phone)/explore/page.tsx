import { Suspense } from "react";
import { ExploreScreen } from "@/components/explore/ExploreScreen";

export default function ExplorePage() {
  return (
    // The room comes from the address, which is only known in the browser.
    <Suspense>
      <ExploreScreen />
    </Suspense>
  );
}
