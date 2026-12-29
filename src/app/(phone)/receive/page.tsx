import { Suspense } from "react";
import { ReceiveFlow } from "@/components/receive/ReceiveFlow";

/** Receive: one address and QR code for the networks that share it. /receive?token=eth narrows it to that token's networks. */
export default function ReceivePage() {
  return (
    <Suspense fallback={null}>
      <ReceiveFlow />
    </Suspense>
  );
}
