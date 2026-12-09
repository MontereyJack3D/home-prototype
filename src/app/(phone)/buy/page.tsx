import { Suspense } from "react";
import { BuyFlow } from "@/components/buy/BuyFlow";

/** Buy: /buy picks a token first, /buy?token=eth goes straight to the amount. */
export default function BuyPage() {
  return (
    <Suspense fallback={null}>
      <BuyFlow />
    </Suspense>
  );
}
