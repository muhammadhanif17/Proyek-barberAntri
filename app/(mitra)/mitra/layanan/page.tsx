import { Suspense } from "react";
import type { Metadata } from "next";

import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { BarbersSection } from "@/components/mitra/barbers-section";
import { NoShopState } from "@/components/mitra/no-shop-state";
import { QueueRulesForm } from "@/components/mitra/queue-rules-form";
import { SectionSkeleton } from "@/components/common/section-card";
import { ServicesSection } from "@/components/mitra/services-section";
import { getOwnerShopDetail } from "@/lib/data/mitra";

export const metadata: Metadata = { title: "Layanan & kapster" };

export default function LayananPage() {
  return (
    <PageContainer>
      <PageHeader title="Layanan & kapster" description="Atur layanan, kapster, dan aturan antrean." />
      <Suspense
        fallback={
          <>
            <SectionSkeleton rows={4} />
            <SectionSkeleton rows={2} />
          </>
        }
      >
        <LayananContent />
      </Suspense>
    </PageContainer>
  );
}

async function LayananContent() {
  const shop = await getOwnerShopDetail();
  if (!shop) return <NoShopState />;

  return (
    <>
      <ServicesSection services={shop.services} />
      <BarbersSection barbers={shop.barbers} />
      <QueueRulesForm
        rules={{
          maxOnlineQueue: shop.maxOnlineQueue,
          skipAfterMin: shop.skipAfterMin,
          closeQueueBeforeMin: shop.closeQueueBeforeMin,
        }}
      />
    </>
  );
}
