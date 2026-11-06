import {
  Clock,
  CreditCard,
  ListOrdered,
  MapPin,
  Scissors,
  Settings,
  Ticket,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export type MenuName = "pelanggan" | "mitra";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Awalan URL lain yang juga membuat menu ini aktif. */
  alsoActiveFor?: string[];
};

export const navMenus: Record<MenuName, { label: string; items: NavItem[] }> = {
  pelanggan: {
    label: "Menu utama",
    items: [
      { href: "/peta", label: "Peta", icon: MapPin, alsoActiveFor: ["/barbershop"] },
      { href: "/antrean", label: "Antrean", icon: Ticket },
      { href: "/riwayat", label: "Riwayat", icon: Clock },
      { href: "/profil", label: "Profil", icon: UserRound },
    ],
  },
  mitra: {
    label: "Menu mitra",
    items: [
      { href: "/mitra/antrean", label: "Antrean", icon: ListOrdered },
      { href: "/mitra/layanan", label: "Layanan", icon: Scissors },
      { href: "/mitra/paket", label: "Paket", icon: CreditCard },
      { href: "/mitra/pengaturan", label: "Pengaturan", icon: Settings },
    ],
  },
};

export function isNavItemActive(item: NavItem, pathname: string) {
  const prefixes = [item.href, ...(item.alsoActiveFor ?? [])];
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
