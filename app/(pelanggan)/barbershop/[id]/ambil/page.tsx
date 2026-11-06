import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { TakeTicketForm } from "@/components/antrean/take-ticket-form";
import { PageContainer } from "@/components/layout/page-header";
import { SectionSkeleton } from "@/components/common/section-card";
import { getMyActiveTicket } from "@/lib/data/me";
import { getQueueSummaries, getShopDetail } from "@/lib/data/shops";

export const metadata: Metadata = { title: "Ambil antrean" };

// Hanya untuk pelanggan yang sudah masuk (diatur proxy.ts).
export default function AmbilPage({ params }: PageProps<"/barbershop/[id]/ambil">) {
  return (
    <PageContainer>
      <Suspense
        fallback={
          <>
            <div className="h-11 w-40 animate-pulse rounded-input bg-border/60" />
            <SectionSkeleton rows={3} />
          </>
        }
      >
        <AmbilContent params={params} />
      </Suspense>
    </PageContainer>
  );
}

async function AmbilContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shop = await getShopDetail(id);
  if (!shop) notFound();
  const [summaries, active] = await Promise.all([getQueueSummaries([id]), getMyActiveTicket()]);

  return (
    <>
      <Link
        href={`/barbershop/${shop.id}`}
        className="flex h-11 items-center gap-2 self-start text-sm font-semibold text-ink hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {shop.name}
      </Link>
      <div className="flex flex-col gap-0.5">
        <h1 className="text-[26px] leading-tight font-bold tracking-tight tablet:text-[32px]">Ambil nomor antrean</h1>
        <p className="text-sm text-muted-foreground">Bayar di tempat. Datang saat giliranmu hampir tiba.</p>
      </div>
      <TakeTicketForm
        shop={shop}
        summary={summaries[shop.id]}
        activeTicket={active ? { ticketNo: active.ticketNo, shopName: active.shopName } : null}
      />
    </>
  );
}
