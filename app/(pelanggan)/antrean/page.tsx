import { Suspense } from "react";
import type { Metadata } from "next";

import { MyTicketView } from "@/components/antrean/my-ticket-view";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { SectionSkeleton } from "@/components/common/section-card";
import { getMyActiveTicket, getMyProfile } from "@/lib/data/me";

export const metadata: Metadata = { title: "Antrean saya" };

export default function AntreanPage() {
  return (
    <PageContainer>
      <PageHeader title="Antrean saya" description="Pantau nomor antreanmu tanpa harus menunggu di tempat." />
      <Suspense fallback={<SectionSkeleton rows={3} />}>
        <AntreanContent />
      </Suspense>
    </PageContainer>
  );
}

async function AntreanContent() {
  const [ticket, profile] = await Promise.all([getMyActiveTicket(), getMyProfile()]);
  return (
    <MyTicketView
      initialTicket={ticket}
      prefs={profile?.prefs ?? { notifyNear: true, notifyCalled: true, notifyPromo: false }}
    />
  );
}
