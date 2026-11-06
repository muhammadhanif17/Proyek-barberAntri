"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock, Star } from "lucide-react";
import { cn } from "cn";

import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";
import type { HistoryItem } from "@/lib/data/me";
import { formatRupiah } from "@/lib/format";
import { formatShortDate } from "@/lib/queue";
import { RatingDialog, type RatingTarget } from "./rating-dialog";

function Stars({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${value} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn("size-4", n <= value ? "fill-highlight text-highlight" : "text-input")}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

export function HistoryList({ items }: { items: HistoryItem[] }) {
  const [rating, setRating] = useState<RatingTarget | null>(null);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Clock}
        title="Belum ada kunjungan"
        description="Kunjungan yang sudah selesai akan muncul di sini, lengkap dengan nilai yang kamu berikan."
        action={
          <Button asChild>
            <Link href="/peta">Cari barbershop</Link>
          </Button>
        }
      />
    );
  }

  return (
    <>
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li
            key={item.ticketId}
            className="flex flex-wrap items-center justify-between gap-3 rounded-card-lg border border-border bg-surface p-4"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <Link href={`/barbershop/${item.shopId}`} className="font-semibold hover:text-primary">
                {item.shopName}
              </Link>
              <span className="text-[13px] text-muted-foreground">
                {formatShortDate(item.finishedAt)} · {item.serviceName} · {formatRupiah(item.price)}
              </span>
              {item.stars ? (
                <Stars value={item.stars} />
              ) : (
                <button
                  type="button"
                  onClick={() => setRating({ ticketId: item.ticketId, shopId: item.shopId, shopName: item.shopName })}
                  className="self-start py-1 text-[13px] font-semibold text-primary hover:underline"
                >
                  Beri nilai
                </button>
              )}
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/barbershop/${item.shopId}/ambil`}>Antre lagi</Link>
            </Button>
          </li>
        ))}
      </ul>
      <RatingDialog target={rating} onClose={() => setRating(null)} />
    </>
  );
}
