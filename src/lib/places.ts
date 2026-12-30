import { ClockIcon, CompassIcon, HomeIcon, InfoIcon, MenuIcon, ShieldIcon, UsersIcon, WalletIcon, type IconComponent } from "@/components/icons";

export type Place = { href: string; label: string; hint: string; Icon: IconComponent; keywords: string[] };

/** Screens search can open. Accounts are added from the wallet itself. */
export const PLACES: Place[] = [
  { href: "/home", label: "Home", hint: "Your balance and what you own", Icon: HomeIcon, keywords: ["balance", "portfolio"] },
  { href: "/explore", label: "Explore", hint: "Things you could own or use", Icon: CompassIcon, keywords: ["discover", "browse"] },
  { href: "/money", label: "Money", hint: "Digital dollars that earn", Icon: WalletIcon, keywords: ["earn", "card"] },
  { href: "/history", label: "Activity", hint: "Every transaction, newest first", Icon: ClockIcon, keywords: ["activity", "history", "transactions", "receipts"] },
  { href: "/settings", label: "Settings", hint: "Shortcuts, currency, networks, notifications", Icon: MenuIcon, keywords: ["preferences", "shortcuts", "currency", "networks", "notifications", "personalize"] },
  { href: "/security", label: "Security", hint: "Lock, recovery phrase, approvals", Icon: ShieldIcon, keywords: ["privacy", "lock", "recovery phrase", "backup", "approvals"] },
  { href: "/help", label: "Help", hint: "Short lessons and support", Icon: InfoIcon, keywords: ["support", "lessons", "learn", "fees"] },
  { href: "/settings?see=contacts", label: "Contacts", hint: "People you send to", Icon: UsersIcon, keywords: ["people", "friends", "address book"] },
];
