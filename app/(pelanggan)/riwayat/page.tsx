import { Suspense } from "react";
import type { Metadata } from "next";

import { HistoryList } from "@/components/antrean/history-list";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { SectionSkeleton } from "@/components/common/section-card";
import { getMyHistory } from "@/lib/data/me";

export const metadata: Metadata = { title: "Riwayat kunjungan" };

export default function RiwayatPage() {
  return (
    <PageContainer>
      <PageHeader title="Riwayat kunjungan" description="Barbershop yang pernah kamu datangi." />
      <Suspense fallback={<SectionSkeleton rows={3} />}>
        <RiwayatContent />
      </Suspense>
    </PageContainer>
  );
}

async function RiwayatContent() {
  const items = await getMyHistory();
  return <HistoryList items={items} />;
}
