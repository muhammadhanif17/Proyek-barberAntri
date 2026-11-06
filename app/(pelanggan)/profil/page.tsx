import { Suspense } from "react";
import type { Metadata } from "next";

import { ProfileView } from "@/components/profil/profile-view";
import { PageContainer, PageHeader } from "@/components/layout/page-header";
import { SectionSkeleton } from "@/components/common/section-card";
import { getMyFavorites, getMyProfile } from "@/lib/data/me";

export const metadata: Metadata = { title: "Profil" };

export default function ProfilPage() {
  return (
    <PageContainer>
      <PageHeader title="Profil" description="Atur akun, notifikasi, dan barbershop favoritmu." />
      <Suspense fallback={<SectionSkeleton rows={3} />}>
        <ProfilContent />
      </Suspense>
    </PageContainer>
  );
}

async function ProfilContent() {
  const [profile, favorites] = await Promise.all([getMyProfile(), getMyFavorites()]);
  if (!profile) return null;
  return <ProfileView profile={profile} favorites={favorites} />;
}
