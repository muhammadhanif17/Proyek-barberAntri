import { Suspense } from "react";

import {
  CustomerSidebarCard,
  CustomerSidebarFooter,
  CustomerTopBarAccount,
} from "@/components/layout/account-slots";
import { AppShell } from "@/components/layout/app-shell";
import { SidebarFooterPlaceholder } from "@/components/layout/sidebar-footer";
import { AvatarPlaceholder, CustomerTopBar } from "@/components/layout/top-bar";

// Rangka untuk semua halaman pelanggan. Folder "(pelanggan)" tidak muncul di URL.
// Tamu boleh membuka Peta & detail barbershop; halaman lain diatur proxy.ts.
export default function PelangganLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      menu="pelanggan"
      topBar={
        <CustomerTopBar
          account={
            <Suspense fallback={<AvatarPlaceholder />}>
              <CustomerTopBarAccount />
            </Suspense>
          }
        />
      }
      sidebarCard={
        <Suspense fallback={null}>
          <CustomerSidebarCard />
        </Suspense>
      }
      sidebarFooter={
        <Suspense fallback={<SidebarFooterPlaceholder />}>
          <CustomerSidebarFooter />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
