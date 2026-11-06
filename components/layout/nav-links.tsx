"use client";

// "use client" = komponen ini jalan di browser, karena perlu tahu URL yang
// sedang dibuka (usePathname) untuk menandai menu yang aktif.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

import { isNavItemActive, navMenus, type MenuName } from "./nav-config";

type NavListProps = {
  menu: MenuName;
  /** "side" = sidebar desktop / rail tablet, "bottom" = tab bar HP. */
  placement: "side" | "bottom";
  pathname?: string | null;
};

const itemStyles = {
  side: cn(
    // Tablet (rail 88px): ikon di atas, label kecil di bawah
    "flex min-h-16 w-full flex-col items-center justify-center gap-1 rounded-button px-1 py-1.5 text-[11px] font-semibold",
    // Desktop (sidebar 240px): ikon dan label sejajar
    "desktop:min-h-[46px] desktop:flex-row desktop:justify-start desktop:gap-3 desktop:rounded-input desktop:px-3 desktop:text-sm",
    "text-bg/80 transition-colors hover:bg-ink-2/60 hover:text-bg",
    "data-[active=true]:bg-ink-2 data-[active=true]:text-highlight desktop:data-[active=true]:text-surface",
  ),
  bottom: cn(
    "flex min-h-[52px] w-full flex-col items-center justify-center gap-1 rounded-button px-1 py-1.5 text-[11px] font-semibold",
    "text-bg/80 transition-colors",
    "data-[active=true]:bg-ink-2 data-[active=true]:text-highlight",
  ),
};

/** Daftar menu tanpa membaca URL (juga dipakai sebagai tampilan cadangan di Suspense). */
export function NavList({ menu, placement, pathname = null }: NavListProps) {
  const { items } = navMenus[menu];

  return (
    <ul
      className={cn(
        placement === "side" ? "flex flex-col gap-1" : "grid grid-cols-4 gap-1",
      )}
    >
      {items.map((item) => {
        const active = pathname ? isNavItemActive(item, pathname) : false;
        const Icon = item.icon;

        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              data-active={active}
              className={itemStyles[placement]}
            >
              <Icon className="size-[22px]" strokeWidth={2} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/** Daftar menu yang menandai halaman aktif sesuai URL. */
export function ActiveNavList(props: Omit<NavListProps, "pathname">) {
  const pathname = usePathname();
  return <NavList {...props} pathname={pathname} />;
}
