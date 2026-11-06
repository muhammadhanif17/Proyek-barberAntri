import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MessageCircle, Navigation } from "lucide-react";
import { cn } from "cn";

import { PageContainer } from "@/components/layout/page-header";
import { SectionCard } from "@/components/common/section-card";
import { FavoriteButton } from "@/components/shop/favorite-button";
import { LiveQueuePanel } from "@/components/shop/live-queue-panel";
import { ShopDistance } from "@/components/shop/shop-distance";
import { Button } from "@/components/ui/button";
import { getQueueSummaries, getShopDetail, getViewerForShop } from "@/lib/data/shops";
import { formatJam, formatRupiah } from "@/lib/format";
import { directionsUrl, formatRating, whatsappUrl } from "@/lib/queue";

export const metadata: Metadata = { title: "Detail barbershop" };

export default function BarbershopPage({ params }: PageProps<"/barbershop/[id]">) {
  return (
    <PageContainer>
      <Link
        href="/peta"
        className="flex h-11 items-center gap-2 self-start text-sm font-semibold text-ink hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Kembali ke peta
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <DetailContent params={params} />
      </Suspense>
    </PageContainer>
  );
}

function initials(name: string) {
  const words = name.replace(/[^\p{L}\s]/gu, "").trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

async function DetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const shop = await getShopDetail(id);
  if (!shop) notFound();
  const [summaries, viewer] = await Promise.all([getQueueSummaries([id]), getViewerForShop(id)]);

  return (
    <div className="grid gap-5 desktop:grid-cols-[minmax(0,1fr)_360px] desktop:items-start">
      <div className="order-first desktop:sticky desktop:top-7 desktop:order-last">
        <LiveQueuePanel
          shopId={shop.id}
          initialSummary={summaries[shop.id]}
          initialIsOpen={shop.isOpen}
          initialAcceptOnline={shop.acceptOnline}
          canTakeTicket={viewer.role !== "owner"}
        />
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <div className="relative h-40 overflow-hidden rounded-card-lg bg-ink-2 tablet:h-52">
          {shop.photoUrl ? (
            <Image
              src={shop.photoUrl}
              alt={`Foto ${shop.name}`}
              fill
              priority
              sizes="(min-width: 1100px) 700px, 100vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-heading text-5xl font-bold text-highlight/80">
              {initials(shop.name)}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <h1 className="text-[26px] leading-tight font-bold tracking-tight tablet:text-[32px]">{shop.name}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-bold",
                shop.isOpen ? "bg-success-soft text-success-text" : "bg-border text-muted-foreground",
              )}
            >
              {shop.isOpen
                ? `Buka · ${formatJam(shop.openTime)}–${formatJam(shop.closeTime)}`
                : `Tutup · buka ${formatJam(shop.openTime)}`}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            ★ {formatRating(shop.rating)} · {shop.address}
            <ShopDistance lat={shop.lat} lng={shop.lng} />
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <FavoriteButton
              shopId={shop.id}
              initialFavorite={viewer.isFavorite}
              role={viewer.role}
            />
            <Button asChild variant="outline" size="sm">
              <a href={directionsUrl(shop.lat, shop.lng)} target="_blank" rel="noopener noreferrer">
                <Navigation aria-hidden="true" />
                Petunjuk arah
              </a>
            </Button>
            {shop.whatsapp && (
              <Button asChild variant="outline" size="sm">
                <a href={whatsappUrl(shop.whatsapp)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle aria-hidden="true" />
                  WhatsApp
                </a>
              </Button>
            )}
          </div>
        </div>

        <SectionCard title="Layanan">
          {shop.services.length === 0 ? (
            <p className="text-sm text-muted-foreground">Barbershop ini belum menambahkan layanan.</p>
          ) : (
            <ul className="flex flex-col">
              {shop.services.map((service) => (
                <li
                  key={service.id}
                  className="flex items-start justify-between gap-4 border-t border-border py-3 first:border-t-0 first:pt-0"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-semibold">{service.name}</span>
                    {service.description && (
                      <span className="text-[13px] text-muted-foreground">{service.description}</span>
                    )}
                    <span className="text-[13px] text-muted-foreground">±{service.durationMin} menit</span>
                  </div>
                  <span className="shrink-0 font-semibold">{formatRupiah(service.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard title="Kapster">
          {shop.barbers.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada data kapster.</p>
          ) : (
            <ul className="grid gap-3 tablet:grid-cols-2 desktop:grid-cols-3">
              {shop.barbers.map((barber) => (
                <li key={barber.id} className="flex items-center gap-3 rounded-card border border-border p-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-border text-sm font-bold">
                    {initials(barber.name)}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="truncate font-semibold">{barber.name}</span>
                    <span
                      className={cn(
                        "self-start rounded-full px-2 py-0.5 text-xs font-bold",
                        barber.isOnDuty ? "bg-success-soft text-success-text" : "bg-border text-muted-foreground",
                      )}
                    >
                      {barber.isOnDuty ? "Tersedia" : "Libur hari ini"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      <div className="h-44 animate-pulse rounded-card-lg bg-border/60" />
      <div className="h-8 w-60 animate-pulse rounded-input bg-border/70" />
      <div className="h-40 animate-pulse rounded-card-lg bg-border/40" />
    </div>
  );
}
