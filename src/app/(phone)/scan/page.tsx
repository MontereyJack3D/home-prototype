import { Suspense } from "react";
import { ScanScreen } from "@/components/scan/ScanScreen";

/** Camera-style screen with three sample codes to tap. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <ScanScreen />
    </Suspense>
  );
}
