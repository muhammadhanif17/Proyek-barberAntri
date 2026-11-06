"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { setShopOpen } from "@/lib/actions/toko";

export function ShopStatusCard({ isOpen }: { isOpen: boolean }) {
  const [optimisticOpen, setOptimisticOpen] = useOptimistic(isOpen);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !optimisticOpen;
    startTransition(async () => {
      setOptimisticOpen(next);
      const result = await setShopOpen(next);
      if (!result.ok) toast.error(result.message);
      else toast.success(next ? "Toko dibuka. Pelanggan bisa ambil antrean." : "Toko ditutup.");
    });
  }

  return (
    <section className="flex flex-wrap items-center justify-between gap-3 rounded-card-lg border border-border bg-surface p-4 tablet:p-5">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold">Status toko</h2>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-xs font-bold",
              optimisticOpen ? "bg-success-soft text-success-text" : "bg-border text-muted-foreground",
            )}
          >
            {optimisticOpen ? "Buka" : "Tutup"}
          </span>
        </div>
        <p className="text-[13px] text-muted-foreground">
          Saat tutup, barbershop tampil abu-abu di peta pelanggan dan tidak bisa diantre.
        </p>
      </div>
      <Button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={optimisticOpen}
        variant={optimisticOpen ? "outline" : "default"}
        className={cn(
          optimisticOpen
            ? "border-danger/40 text-danger-text hover:bg-danger-soft hover:text-danger-text"
            : "bg-success text-surface hover:bg-success/90",
        )}
      >
        {optimisticOpen ? "Tutup toko sekarang" : "Buka toko"}
      </Button>
    </section>
  );
}
