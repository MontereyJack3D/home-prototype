"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRightIcon, type IconComponent } from "@/components/icons";

/** A titled group of rows. */
export function Group({ title, note, children }: { title?: string; note?: ReactNode; children: ReactNode }) {
  return (
    <section>
      {title && <h2 className="mb-2 text-sm font-medium text-secondary">{title}</h2>}
      <div className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">{children}</div>
      {note && <p className="mt-2 text-sm text-muted">{note}</p>}
    </section>
  );
}

/** A row that opens another screen. The value says how things stand now. */
export function RowLink({ href, label, hint, warn, Icon, onClick }: { href: string; label: string; hint?: string; warn?: boolean; Icon?: IconComponent; onClick?: () => void }) {
  return (
    <Link href={href} onClick={onClick} className="flex min-h-[60px] items-center gap-3 rounded-card px-4 py-2 hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
      {Icon && <Icon size={20} className="shrink-0 text-secondary" />}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {hint && <span className={`block text-sm ${warn ? "text-warning" : "text-muted"}`}>{hint}</span>}
      </span>
      <ChevronRightIcon size={16} className="shrink-0 text-muted" />
    </Link>
  );
}

export const inputCls = "mt-1 min-h-[48px] w-full rounded-card border border-border bg-raised px-3 text-fg placeholder:text-muted focus:border-accent focus:outline-none";
