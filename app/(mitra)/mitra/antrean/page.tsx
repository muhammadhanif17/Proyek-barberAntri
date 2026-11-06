import { Suspense } from "react";
import type { Metadata } from "next";

import { PageContainer } from "@/components/layout/page-header";
import { NoShopState } from "@/components/mitra/no-shop-state";
import { QueueDashboard } from "@/components/mitra/queue-dashboard";
import { SectionSkeleton } from "@/components/common/section-card";
import { getOwnerShopDetail, getOwnerTicketsToday } from "@/lib/data/mitra";

export const metadata: Metadata = { title: "Antrean hari ini" };

export default function MitraAntreanPage() {
  return (
    <PageContainer>
      <Suspense
        fallback={
          <>
            <div className="h-9 w-56 animate-pulse rounded-input bg-border/70" />
            <SectionSkeleton rows={2} />
            <SectionSkeleton rows={3} />
          </>
        }
      >
        <DashboardContent />
      </Suspense>
    </PageContainer>
  );
}

async function DashboardContent() {
  const shop = await getOwnerShopDetail();
  if (!shop) return <NoShopState />;
  const tickets = await getOwnerTicketsToday(shop.id);

  return (
    <QueueDashboard
      shop={{ id: shop.id, isOpen: shop.isOpen, acceptOnline: shop.acceptOnline }}
      services={shop.services}
      initialTickets={tickets}
    />
  );
}
