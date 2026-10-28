// Navigation entries shared by the phone tab bar and desktop rail.
import {
  Coffee,
  House,
  LayoutDashboard,
  ReceiptText,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; adminOnly?: boolean };

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/build", label: "Build", icon: Coffee },
  { href: "/creations", label: "Mine", icon: Sparkles },
  { href: "/orders", label: "Orders", icon: ReceiptText },
  { href: "/me", label: "Me", icon: UserRound },
  { href: "/admin", label: "Admin", icon: LayoutDashboard, adminOnly: true },
];

export function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
