import { Suspense } from "react";
import { Checkout } from "@/components/extension/Checkout";

/** A purchase asked for by the site in the Extension view. /checkout?item=low-tide */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <Checkout />
    </Suspense>
  );
}
