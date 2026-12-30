"use client";

import { BellIcon, ChevronDownIcon, ClockIcon, MenuIcon, SearchIcon } from "@/components/icons";
import { ByNav } from "@/components/ui/ByNav";
import { IconButton } from "@/components/ui/IconButton";
import { Skeleton } from "@/components/ui/Skeleton";

export type HeaderProps = {
  /** null while loading: shows a skeleton instead of a name. */
  accountName: string | null;
  unreadNotifications?: number;
  onAccountClick?: () => void;
  historyHref?: string;
  /** When set, shows search. With the current bar it sits beside History; with the proposed bar Activity is a tab, so there is no History. */
  searchHref?: string;
  onNotificationsClick?: () => void;
  onMenuClick?: () => void;
  /** Turn off the sticky position, e.g. in the component gallery. */
  sticky?: boolean;
};

/** Account switcher on the left, where a long name is cut short; Search, History, Notifications, Menu on the right. All 44px targets. */
export function Header({
  accountName,
  unreadNotifications = 0,
  onAccountClick,
  historyHref = "/history",
  searchHref,
  onNotificationsClick,
  onMenuClick,
  sticky = true,
}: HeaderProps) {
  const history = (
    <IconButton label="History" href={historyHref}>
      <ClockIcon />
    </IconButton>
  );
  const count = unreadNotifications > 99 ? "99+" : String(unreadNotifications);

  return (
    <header
      className={`${sticky ? "sticky top-0" : ""} z-10 flex items-center justify-between bg-bg px-2 pt-[max(env(safe-area-inset-top),12px)] pb-2 sm:pt-4`}
    >
      <button
        type="button"
        onClick={onAccountClick}
        aria-label={accountName ? `Account: ${accountName}. Switch account` : "Switch account"}
        className="flex min-h-[44px] min-w-0 items-center gap-2 rounded-pill px-3 hover:bg-raised focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span aria-hidden className="h-7 w-7 shrink-0 rounded-full bg-gradient-to-br from-accent to-gain" />
        {accountName ? (
          <span className="truncate font-medium">{accountName}</span>
        ) : (
          <Skeleton className="h-4 w-20" />
        )}
        <ChevronDownIcon size={16} className="shrink-0 text-muted" />
      </button>

      <div className="flex shrink-0 items-center">
        {searchHref && (
          <IconButton label="Search or do anything" href={searchHref}>
            <SearchIcon />
          </IconButton>
        )}
        {searchHref ? <ByNav current={history} /> : history}
        <IconButton
          label={
            unreadNotifications > 0
              ? `Notifications, ${unreadNotifications} unread`
              : "Notifications"
          }
          onClick={onNotificationsClick}
        >
          <BellIcon />
          {unreadNotifications > 0 && (
            <span
              aria-hidden
              className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-loss px-1 text-[10px] font-semibold text-bg"
            >
              {count}
            </span>
          )}
        </IconButton>
        <IconButton label="Menu" onClick={onMenuClick}>
          <MenuIcon />
        </IconButton>
      </div>
    </header>
  );
}
