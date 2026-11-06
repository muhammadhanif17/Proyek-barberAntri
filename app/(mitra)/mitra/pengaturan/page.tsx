import { Suspense } from "react";
import type { Metadata } from "next";

import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { NoShopState } from "@/components/mitra/no-shop-state";
import { SectionSkeleton } from "@/components/common/section-card";
import { ShopPhotoCard } from "@/components/mitra/shop-photo-card";
import { ShopProfileForm } from "@/components/mitra/shop-profile-form";
import { ShopStatusCard } from "@/components/mitra/shop-status-card";
import { getOwnerShopDetail } from "@/lib/data/mitra";

export const metadata: Metadata = { title: "Pengaturan toko" };

export default function PengaturanPage() {
  return (
    <PageContainer>
      <PageHeader title="Pengaturan toko" description="Atur status buka, jam operasional, dan profil barbershop." />
      <Suspense
        fallback={
          <>
            <SectionSkeleton rows={1} />
            <SectionSkeleton rows={4} />
          </>
        }
      >
        <PengaturanContent />
      </Suspense>
    </PageContainer>
  );
}

async function PengaturanContent() {
  const shop = await getOwnerShopDetail();
  if (!shop) return <NoShopState />;

  return (
    <>
      <ShopStatusCard isOpen={shop.isOpen} />
      <ShopProfileForm
        shop={{
          name: shop.name,
          whatsapp: shop.whatsapp,
          openTime: shop.openTime,
          closeTime: shop.closeTime,
          address: shop.address,
          lat: shop.lat,
          lng: shop.lng,
        }}
      />
      <ShopPhotoCard shopId={shop.id} photoUrl={shop.photoUrl} />
    </>
  );
}
