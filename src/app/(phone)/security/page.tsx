import { Suspense } from "react";
import { SecurityScreen } from "@/components/settings/SecurityScreen";

/** Lock, recovery phrase, approvals, hidden tokens and data. ?see= opens one of them. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <SecurityScreen />
    </Suspense>
  );
}
