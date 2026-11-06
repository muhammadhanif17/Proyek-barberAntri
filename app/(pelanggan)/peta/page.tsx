import { Suspense } from "react";
import type { Metadata } from "next";

import { PetaView } from "@/components/peta/peta-view";
import { getQueueSummaries, getShops } from "@/lib/data/shops";

export const metadata: Metadata = { title: "Cari barbershop" };

export default function PetaPage() {
  return (
    <Suspense fallback={<PetaSkeleton />}>
      <PetaContent />
    </Suspense>
  );
}

async function PetaContent() {
  const [shops, summaries] = await Promise.all([getShops(), getQueueSummaries()]);
  return <PetaView shops={shops} initialSummaries={summaries} />;
}

function PetaSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-4 tablet:p-6 desktop:w-[420px] desktop:pt-7" aria-hidden="true">
      <div className="h-9 w-56 animate-pulse rounded-input bg-border/70" />
      <div className="h-12 animate-pulse rounded-input bg-border/50" />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-20 animate-pulse rounded-card bg-border/40" />
      ))}
    </div>
  );
}
