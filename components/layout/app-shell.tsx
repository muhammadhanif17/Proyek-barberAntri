import { Suspense } from "react";
import Link from "next/link";

import { Logo } from "./logo";
import { ActiveNavList, NavList } from "./nav-links";
import { navMenus, type MenuName } from "./nav-config";

type AppShellProps = {
  menu: MenuName;
  /** Bar putih di atas, khusus HP. */
  topBar: React.ReactNode;
  /** Kartu info di sidebar, khusus desktop. */
  sidebarCard?: React.ReactNode;
  /** Bagian paling bawah sidebar/rail: tombol Keluar (atau Masuk untuk tamu). */
  sidebarFooter: React.ReactNode;
  children: React.ReactNode;
};

/**
 * Rangka halaman yang sama untuk pelanggan dan mitra.
 * - HP (< 700px): top bar putih + tab bar gelap di bawah
 * - Tablet (700-1099px): rail gelap 88px di kiri
 * - Desktop (>= 1100px): sidebar gelap 240px di kiri
 *
 * Bagian yang bergantung pada akun (topBar, sidebarCard, sidebarFooter) dikirim
 * dari layout dan dibungkus <Suspense> di sana, supaya rangka tetap tampil cepat.
 */
export function AppShell({ menu, topBar, sidebarCard, sidebarFooter, children }: AppShellProps) {
  const navLabel = navMenus[menu].label;

  // Menu yang menandai halaman aktif dibungkus Suspense: kalau URL belum
  // diketahui saat halaman disiapkan (mis. /barbershop/[id]), menu
  // tetap tampil dulu tanpa tanda aktif, lalu diperbarui di browser.
  const sideNav = (
    <Suspense fallback={<NavList menu={menu} placement="side" />}>
      <ActiveNavList menu={menu} placement="side" />
    </Suspense>
  );
  const bottomNav = (
    <Suspense fallback={<NavList menu={menu} placement="bottom" />}>
      <ActiveNavList menu={menu} placement="bottom" />
    </Suspense>
  );

  return (
    <div className="flex flex-1 flex-col tablet:flex-row">
      {/* HP: bar putih di atas */}
      <header className="tablet:hidden">{topBar}</header>

      {/* Tablet & desktop: rail / sidebar gelap */}
      <aside className="sticky top-0 hidden h-dvh w-[88px] shrink-0 flex-col gap-5 overflow-y-auto bg-ink px-2.5 py-5 tablet:flex desktop:w-60 desktop:px-4 desktop:py-6">
        <Link
          href="/"
          aria-label="BarberAntri, ke beranda"
          className="flex justify-center desktop:justify-start desktop:px-2"
        >
          <Logo tone="dark" textClassName="hidden desktop:inline" />
        </Link>

        <nav aria-label={navLabel}>{sideNav}</nav>

        {sidebarCard && <div className="hidden desktop:block">{sidebarCard}</div>}

        <div className="mt-auto">{sidebarFooter}</div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">{children}</main>

      {/* HP: tab bar gelap yang menempel di bawah */}
      <nav
        aria-label={navLabel}
        className="sticky bottom-0 z-30 bg-ink px-1.5 pt-1.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] tablet:hidden"
      >
        {bottomNav}
      </nav>
    </div>
  );
}
