"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BottomSheet } from "@/components/BottomSheet";

/** A BottomSheet opened by an intercepted route. Closing goes back in history. */
export function RouteSheet({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <BottomSheet open title={title} onClose={() => router.back()}>
      {children}
    </BottomSheet>
  );
}
