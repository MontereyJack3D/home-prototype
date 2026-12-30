"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BottomSheet } from "@/components/BottomSheet";

/** A BottomSheet opened by an intercepted route. Closing goes back in history. */
export function RouteSheet({ title, tall, children }: { title: string; tall?: boolean; children: ReactNode }) {
  const router = useRouter();
  return (
    <BottomSheet open title={title} tall={tall} onClose={() => router.back()}>
      {children}
    </BottomSheet>
  );
}
