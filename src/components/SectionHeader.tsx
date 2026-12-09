import Link from "next/link";
import { ChevronRightIcon } from "@/components/icons";

export type SectionHeaderProps = {
  title: string;
  /** Optional subtotal on the right, e.g. "$111.50". */
  value?: string;
  /** Optional link, e.g. "See all". Shown instead of value when both are set. */
  action?: { label: string; href: string };
  id?: string;
};

export function SectionHeader({ title, value, action, id }: SectionHeaderProps) {
  return (
    <div className="flex min-h-[44px] items-center justify-between gap-3">
      <h2 id={id} className="font-display text-lg font-semibold">
        {title}
      </h2>
      {action ? (
        <Link
          href={action.href}
          className="-mr-2 flex min-h-[44px] items-center gap-0.5 px-2 text-sm font-medium text-accent"
        >
          {action.label}
          <ChevronRightIcon size={16} />
        </Link>
      ) : (
        value && <span className="font-display text-base text-secondary">{value}</span>
      )}
    </div>
  );
}
