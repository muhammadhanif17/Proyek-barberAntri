import Image from "next/image";
import { cn } from "cn";

import { StatusBadge } from "@/components/shop/status-badge";
import type { ShopListItem } from "@/lib/data/shops";
import { formatJam } from "@/lib/format";
import { crowdLevel, formatDistance, formatPriceShort, formatRating, type QueueSummary } from "@/lib/queue";

function initials(name: string) {
  const words = name.replace(/[^\p{L}\s]/gu, "").trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

export function hoursText(shop: Pick<ShopListItem, "isOpen" | "openTime" | "closeTime">) {
  return shop.isOpen ? `s/d ${formatJam(shop.closeTime)}` : `Tutup, buka ${formatJam(shop.openTime)}`;
}

export function waitText(shop: Pick<ShopListItem, "isOpen" | "acceptOnline">, summary: QueueSummary) {
  if (!shop.isOpen) return "Belum bisa antre";
  const base = `${summary.waitingCount} menunggu · ±${summary.estWaitMin} mnt`;
  return shop.acceptOnline ? base : `${base} · online dijeda`;
}

type ShopCardProps = {
  shop: ShopListItem;
  summary: QueueSummary;
  distanceKm: number | null;
  selected: boolean;
  onSelect: () => void;
};

/** Kartu barbershop di daftar peta. */
export function ShopCard({ shop, summary, distanceKm, selected, onSelect }: ShopCardProps) {
  const level = crowdLevel(summary.waitingCount, shop.isOpen);
  const meta = [
    distanceKm !== null ? formatDistance(distanceKm) : null,
    `★ ${formatRating(shop.rating)}`,
    shop.minPrice !== null ? `mulai ${formatPriceShort(shop.minPrice)}` : null,
    hoursText(shop),
  ].filter(Boolean);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        "flex w-full items-center gap-3 rounded-card border-2 bg-surface p-3 text-left transition-colors",
        selected ? "border-primary" : "border-border hover:border-input",
      )}
    >
      <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-button bg-ink-2 font-heading text-base font-bold text-highlight">
        {shop.photoUrl ? (
          <Image src={shop.photoUrl} alt="" fill sizes="56px" className="object-cover" />
        ) : (
          initials(shop.name)
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-start justify-between gap-2">
          <span className="truncate font-semibold">{shop.name}</span>
          <StatusBadge level={level} />
        </span>
        <span className="truncate text-[13px] text-muted-foreground">{meta.join(" · ")}</span>
        <span className={cn("text-[13px] font-semibold", shop.isOpen ? "text-ink" : "text-muted-foreground")}>
          {waitText(shop, summary)}
        </span>
      </span>
    </button>
  );
}
