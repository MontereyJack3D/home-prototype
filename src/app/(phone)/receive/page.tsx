import { Suspense } from "react";
import { ReceiveFlow } from "@/components/receive/ReceiveFlow";

/** Receive: your address per network, with copy and QR. /receive?token=eth narrows it to that token's networks. */
export default function ReceivePage() {
  return (
    <Suspense fallback={null}>
      <ReceiveFlow />
    </Suspense>
  );
}
