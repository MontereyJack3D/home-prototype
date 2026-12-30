import type { ReactNode } from "react";

/**
 * Inline stroke icons on a 24px grid. No emoji, no icon fonts.
 * Decorative by default (aria-hidden): label the button or link that holds them.
 */

export type IconProps = {
  size?: number;
  strokeWidth?: number;
  className?: string;
};

export type IconComponent = (props: IconProps) => ReactNode;

function icon(name: string, paths: ReactNode): IconComponent {
  function Icon({ size = 20, strokeWidth = 1.75, className }: IconProps) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className={className}
      >
        {paths}
      </svg>
    );
  }
  Icon.displayName = `${name}Icon`;
  return Icon;
}

// Navigation and chrome
export const ClockIcon = icon("Clock", <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>);
export const BellIcon = icon("Bell", <><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>);
export const MenuIcon = icon("Menu", <path d="M4 6h16M4 12h16M4 18h16" />);
export const ChevronDownIcon = icon("ChevronDown", <path d="m6 9 6 6 6-6" />);
export const ChevronRightIcon = icon("ChevronRight", <path d="m9 18 6-6-6-6" />);
export const ArrowLeftIcon = icon("ArrowLeft", <path d="M19 12H5M12 19l-7-7 7-7" />);
export const CloseIcon = icon("Close", <path d="M18 6 6 18M6 6l12 12" />);
export const SearchIcon = icon("Search", <><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>);
export const HomeIcon = icon("Home", <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z" />);
export const CompassIcon = icon("Compass", <><circle cx="12" cy="12" r="9" /><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z" /></>);
export const WalletIcon = icon("Wallet", <><path d="M20 7V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-2" /><path d="M21 9h-5a3 3 0 0 0 0 6h5Z" /></>);
export const UsersIcon = icon("Users", <><circle cx="9" cy="8" r="4" /><path d="M2 21v-1a6 6 0 0 1 12 0v1" /><path d="M16 3.5a4 4 0 0 1 0 9" /><path d="M22 21v-1a6 6 0 0 0-4-5.6" /></>);

// Status
export const AlertTriangleIcon = icon("AlertTriangle", <><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></>);
export const ShieldIcon = icon("Shield", <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /><path d="M12 8v4M12 16h.01" /></>);
export const InfoIcon = icon("Info", <><circle cx="12" cy="12" r="9" /><path d="M12 16v-4M12 8h.01" /></>);
export const CheckIcon = icon("Check", <path d="M20 6 9 17l-5-5" />);
export const SpinnerIcon = icon("Spinner", <path d="M21 12a9 9 0 1 1-6.2-8.6" />);
export const EyeIcon = icon("Eye", <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>);
export const EyeOffIcon = icon("EyeOff", <><path d="m3 3 18 18" /><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-2.4 3.3" /><path d="M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>);
export const GlobeIcon = icon("Globe", <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18" /></>);

// Actions
export const PlusIcon = icon("Plus", <path d="M12 5v14M5 12h14" />);
export const SendIcon = icon("Send", <path d="M7 17 17 7M7 7h10v10" />);
export const ReceiveIcon = icon("Receive", <path d="M17 7 7 17M17 17H7V7" />);
export const SwapIcon = icon("Swap", <path d="m8 3-4 4 4 4M4 7h16M16 21l4-4-4-4M20 17H4" />);
export const CashIcon = icon("Cash", <><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2" /><path d="M6 12h.01M18 12h.01" /></>);
export const BridgeIcon = icon("Bridge", <><circle cx="6" cy="19" r="3" /><circle cx="18" cy="5" r="3" /><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" /></>);
export const CandlesIcon = icon("Candles", <><path d="M9 5v4M9 15v4M15 3v2M15 13v6" /><rect x="7" y="9" width="4" height="6" rx="1" /><rect x="13" y="5" width="4" height="8" rx="1" /></>);
export const TargetIcon = icon("Target", <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>);
export const CopyIcon = icon("Copy", <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M4 16V6a2 2 0 0 1 2-2h10" /></>);
export const SavingsIcon = icon("Savings", <><circle cx="12" cy="12" r="9" /><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2" /></>);
export const QrIcon = icon("Qr", <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3M21 14v.01M14 21h.01M17 21h4v-4" /></>);
export const LayersIcon = icon("Layers", <><path d="M12 2 2 7l10 5 10-5-10-5Z" /><path d="m2 17 10 5 10-5" /><path d="m2 12 10 5 10-5" /></>);
export const DownloadIcon = icon("Download", <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />);
export const ArrowDownIcon = icon("ArrowDown", <path d="M12 5v14M19 12l-7 7-7-7" />);
export const StarIcon = icon("Star", <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9Z" />);
export const TrendUpIcon = icon("TrendUp", <path d="m3 17 6-6 4 4 8-8M15 7h6v6" />);
export const TrendDownIcon = icon("TrendDown", <path d="m3 7 6 6 4-4 8 8M15 17h6v-6" />);
export const MoreIcon = icon("More", <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3} />);
export const ShareIcon = icon("Share", <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />);
export const PencilIcon = icon("Pencil", <path d="M4 20h4L19 9l-4-4L4 16v4ZM13 7l4 4" />);
export const CardIcon = icon("Card", <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20M6 15h4" /></>);
export const ExpandIcon = icon("Expand", <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />);
export const CollapseIcon = icon("Collapse", <path d="M20 10h-6V4M14 10l6-6M4 14h6v6M10 14l-6 6" />);
