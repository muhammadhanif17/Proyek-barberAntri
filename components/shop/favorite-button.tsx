"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { setFavorite } from "@/lib/actions/antrean";

type Props = {
  shopId: string;
  initialFavorite: boolean;
  /** null = tamu (diarahkan ke Masuk). */
  role: "customer" | "owner" | null;
};

export function FavoriteButton({ shopId, initialFavorite, role }: Props) {
  const [favorite, setOptimisticFavorite] = useOptimistic(initialFavorite);
  const [, startTransition] = useTransition();

  if (role === "owner") return null;

  if (role === null) {
    return (
      <Button asChild variant="outline" size="sm">
        <Link href={`/masuk?next=${encodeURIComponent(`/barbershop/${shopId}`)}`}>
          <Heart aria-hidden="true" />
          Simpan favorit
        </Link>
      </Button>
    );
  }

  function toggle() {
    const next = !favorite;
    startTransition(async () => {
      setOptimisticFavorite(next);
      const result = await setFavorite(shopId, next);
      if (!result.ok) toast.error(result.message);
      else toast.success(next ? "Disimpan ke favorit" : "Dihapus dari favorit");
    });
  }

  return (
    <Button variant="outline" size="sm" onClick={toggle} aria-pressed={favorite}>
      <Heart className={cn(favorite && "fill-primary text-primary")} aria-hidden="true" />
      {favorite ? "Favorit" : "Simpan favorit"}
    </Button>
  );
}
