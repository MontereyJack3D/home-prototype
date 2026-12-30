import { Suspense } from "react";
import { SiteScreen } from "@/components/sites/SiteScreen";

/** The in-app browser: /site?id=pond, or /site?url= for an address nobody has checked. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <SiteScreen />
    </Suspense>
  );
}
