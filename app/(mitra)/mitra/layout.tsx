import { Suspense } from "react";

import { MitraSidebarCard, MitraTopBarAccount } from "@/components/layout/account-slots";
import { AppShell } from "@/components/layout/app-shell";
import { ShopInfoCard } from "@/components/layout/sidebar-card";
import { SidebarSignOut } from "@/components/layout/sidebar-footer";
import { MitraTopBar } from "@/components/layout/top-bar";

// Rangka untuk semua halaman mitra (/mitra/...). Wajib masuk sebagai mitra:
// proxy.ts mengarahkan lebih dulu, lalu account-slots mengecek peran aslinya.
export default function MitraLayout({ children }: LayoutProps<"/mitra">) {
  return (
    <AppShell
      menu="mitra"
      topBar={
        <Suspense fallback={<MitraTopBar shopName="Memuat…" statusText="" />}>
          <MitraTopBarAccount />
        </Suspense>
      }
      sidebarCard={
        <Suspense fallback={<ShopInfoCard shopName="Memuat…" statusText="" />}>
          <MitraSidebarCard />
        </Suspense>
      }
      sidebarFooter={<SidebarSignOut />}
    >
      {children}
    </AppShell>
  );
}
