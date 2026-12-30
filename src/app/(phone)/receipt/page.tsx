import { Suspense } from "react";
import { ReceiptScreen } from "@/components/receipt/ReceiptScreen";

/** One transaction: on its way, then its receipt. /receipt?id= */
export default function ReceiptPage() {
  return (
    <Suspense fallback={null}>
      <ReceiptScreen />
    </Suspense>
  );
}
