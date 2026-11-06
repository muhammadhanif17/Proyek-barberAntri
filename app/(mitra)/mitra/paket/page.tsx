import type { Metadata } from "next";
import { CreditCard } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { PageContainer, PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Paket langganan" };

export default function Page() {
  return (
    <PageContainer>
      <PageHeader title="Paket langganan" description="Pelanggan selalu gratis. Mitra memilih paket sesuai ukuran barbershop." />
      <EmptyState
        icon={CreditCard}
        title="Pilihan paket segera hadir"
        description="Paket Starter, Pro, dan Bisnis beserta riwayat tagihan akan tampil di sini."
      />
    </PageContainer>
  );
}
