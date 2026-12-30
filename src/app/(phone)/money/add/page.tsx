import { Suspense } from "react";
import { MoneyAdd } from "@/components/money/MoneyAdd";

/** Add to Money. /money/add?token=dai skips the picker. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <MoneyAdd />
    </Suspense>
  );
}
