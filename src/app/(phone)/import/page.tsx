import { Suspense } from "react";
import { ImportFlow } from "@/components/import/ImportFlow";

/** Add a token or NFT by its address. */
export default function Page() {
  return (
    <Suspense fallback={null}>
      <ImportFlow />
    </Suspense>
  );
}
