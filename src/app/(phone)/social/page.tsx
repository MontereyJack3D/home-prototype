import { Suspense } from "react";
import { SocialScreen } from "@/components/explore/SocialScreen";

/** Social, a tab in the current bar. The same traders as Explore's Follow room in the proposed bar. */
export default function SocialPage() {
  return (
    <Suspense fallback={null}>
      <SocialScreen />
    </Suspense>
  );
}
