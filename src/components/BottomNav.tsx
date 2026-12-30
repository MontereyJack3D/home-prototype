"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClockIcon, CompassIcon, HomeIcon, PlusIcon, UsersIcon, WalletIcon } from "@/components/icons";
import { ByNav } from "@/components/ui/ByNav";
import type { NavVersion } from "@/lib/store";

export type NavTab = "home" | "explore" | "money" | "social" | "activity";

export type BottomNavProps = {
  /** Defaults to the tab matching the current path. */
  active?: NavTab;
  /** Where + goes. /actions opens as a sheet over the current screen. */
  plusHref?: string;
  onPlus?: () => void;
  sticky?: boolean;
  /** Defaults to the bar picked in Demo controls. */
  version?: NavVersion;
};

type Tab = { id: NavTab; href: string; label: string; Icon: typeof HomeIcon };

const SHARED: Tab[] = [
  { id: "home", href: "/home", label: "Home", Icon: HomeIcon },
  { id: "explore", href: "/explore", label: "Explore", Icon: CompassIcon },
  { id: "money", href: "/money", label: "Money", Icon: WalletIcon },
];

const TABS: Record<NavVersion, Tab[]> = {
  current: [...SHARED, { id: "social", href: "/social", label: "Social", Icon: UsersIcon }],
  proposed: [...SHARED, { id: "activity", href: "/history", label: "Activity", Icon: ClockIcon }],
};

/**
 * Current: Home, Explore, Money, Social in a pill, plus a floating + that opens the full action menu.
 * Proposed: Home, Explore, Money, Activity and no +. The same bar would ship on mobile and extension.
 */
export function BottomNav({ version, ...props }: BottomNavProps) {
  if (version) return <Bar {...props} nav={version} />;
  return <ByNav current={<Bar {...props} nav="current" />} proposed={<Bar {...props} nav="proposed" />} />;
}

function Bar({ active, plusHref = "/actions", onPlus, sticky = true, nav }: Omit<BottomNavProps, "version"> & { nav: NavVersion }) {
  const pathname = usePathname();
  const tabs = TABS[nav];
  const current = active ?? tabs.find((t) => pathname?.startsWith(t.href))?.id;

  const plusCls =
    "flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accent text-bg shadow-lg shadow-accent/20 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

  return (
    <div
      className={`${sticky ? "sticky bottom-0" : "relative"} z-20 flex items-center gap-3 bg-bg before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-6 before:bg-gradient-to-t before:from-bg before:to-transparent px-4 pt-3 pb-[max(env(safe-area-inset-bottom),16px)]`}
    >
      <nav
        aria-label="Main"
        className="flex flex-1 items-center justify-between rounded-pill border border-border bg-surface/95 px-2 py-1 backdrop-blur"
      >
        {tabs.map(({ id, href, label, Icon }) => {
          const isActive = current === id;
          const cls = `flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-1 rounded-pill text-[11px] focus-visible:outline-2 focus-visible:outline-accent ${
            isActive ? "text-fg" : "text-muted hover:text-secondary"
          }`;
          const content = (
            <>
              <Icon size={20} strokeWidth={isActive ? 2.25 : 1.75} />
              {label}
            </>
          );
          return (
            <Link key={id} href={href} aria-current={isActive ? "page" : undefined} className={cls}>
              {content}
            </Link>
          );
        })}
      </nav>
      {nav === "proposed" ? null : onPlus ? (
        <button type="button" onClick={onPlus} aria-label="All actions" className={plusCls}>
          <PlusIcon size={26} strokeWidth={2.5} />
        </button>
      ) : (
        <Link href={plusHref} scroll={false} aria-label="All actions" className={plusCls}>
          <PlusIcon size={26} strokeWidth={2.5} />
        </Link>
      )}
    </div>
  );
}
