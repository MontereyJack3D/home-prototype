"use client";

import Link from "next/link";
import { CODES } from "@/data/samples";
import { useAppStore } from "@/lib/store";
import { ConditionBanner } from "@/components/ConditionNotice";
import { EmptyState, FlowPage } from "@/components/flow/kit";
import { FakeQr } from "@/components/receive/FakeQr";

/** A camera view with three sample codes to tap. It never turns on the real camera. */
export function ScanScreen() {
  const offline = useAppStore((s) => s.condition === "offline");
  const extension = useAppStore((s) => s.device === "extension");
  if (extension)
    return (
      <FlowPage title="Scan QR">
        <EmptyState title="Scanning needs a phone camera" body="Here you can paste an address instead." action={{ label: "Send to an address", href: "/send" }} />
      </FlowPage>
    );
  return (
    <FlowPage title="Scan QR">
      <ConditionBanner />
      <div className="relative overflow-hidden rounded-card border border-border bg-[radial-gradient(circle_at_30%_20%,#1d2230,#0b0c0f_70%)] p-6">
        <span aria-hidden className="pointer-events-none absolute inset-4 rounded-card border-2 border-dashed border-fg/30" />
        <span aria-hidden className="pointer-events-none absolute inset-x-6 top-1/2 h-px animate-pulse bg-accent motion-reduce:animate-none" />
        <p className="relative text-center text-sm text-secondary">Point at a code. In this demo, tap one.</p>
        <ul className="relative mt-4 grid gap-3">
          {CODES.map((c) => (
            <li key={c.id}>
              <Link href={c.href} className="flex min-h-[96px] items-center gap-4 rounded-card bg-surface/90 p-3 hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent">
                <span aria-hidden className="rounded-lg bg-white p-2">
                  <FakeQr value={c.id} size={64} />
                </span>
                <span>
                  <span className="block font-medium">{c.title}</span>
                  <span className="block text-sm text-secondary">{c.body}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-sm text-muted">
        {offline ? "You're offline. You can read a code, but sending and connecting have to wait." : "Scanning only fills in the details. You always review before anything is sent or connected."}
      </p>
    </FlowPage>
  );
}
