import { Suspense } from "react";
import { MoneyOut } from "@/components/money/MoneyOut";

/** Move out of Money. /money/out?where=wallet, bank or person. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <MoneyOut />
    </Suspense>
  );
}
