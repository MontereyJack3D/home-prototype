import { Suspense } from "react";
import { SendFlow } from "@/components/token/SendFlow";

/** Send: /send picks a token first, /send?token=usdc&to=sam&amount=5 fills in the details. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <SendFlow />
    </Suspense>
  );
}
