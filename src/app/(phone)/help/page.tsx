import { Suspense } from "react";
import { HelpScreen } from "@/components/settings/HelpScreen";

/** Short lessons and support. ?see= opens one of them. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <HelpScreen />
    </Suspense>
  );
}
