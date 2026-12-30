import { Suspense } from "react";
import { CardScreen } from "@/components/money/CardScreen";

/** The card, or one page about getting one. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <CardScreen />
    </Suspense>
  );
}
