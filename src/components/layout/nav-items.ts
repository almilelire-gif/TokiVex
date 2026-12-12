import { Bookmark, CalendarDays, CircleUser, House, LayoutGrid, type LucideIcon } from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Inicio", icon: House },
  { href: "/mis-listas", label: "Mis listas", icon: Bookmark },
  { href: "/explorar", label: "Explorar", icon: LayoutGrid },
  { href: "/calendario", label: "Calendario", icon: CalendarDays },
  { href: "/cuenta", label: "Cuenta", icon: CircleUser },
];

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
