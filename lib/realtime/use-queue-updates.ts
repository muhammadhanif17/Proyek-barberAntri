"use client";

import { useEffect, useRef } from "react";

import { createClient } from "@/lib/supabase/client";

/**
 * Panggil `onChange` setiap kali antrean berubah (siaran Supabase Realtime dari
 * database), saat tab dibuka lagi, dan berkala sebagai cadangan.
 * `shopIds` = hanya peduli barbershop tertentu (kosong = semua).
 */
export function useQueueUpdates(
  onChange: () => void,
  { shopIds, intervalMs = 30_000 }: { shopIds?: string[]; intervalMs?: number } = {},
) {
  const callback = useRef(onChange);
  useEffect(() => {
    callback.current = onChange;
  });

  const shopKey = shopIds?.join(",") ?? "";

  useEffect(() => {
    const watched = shopKey ? new Set(shopKey.split(",")) : null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Gabungkan beberapa perubahan beruntun jadi satu kali ambil data.
    const trigger = () => {
      clearTimeout(timer);
      timer = setTimeout(() => callback.current(), 250);
    };

    const supabase = createClient();
    const channel = supabase
      .channel("antrean")
      .on("broadcast", { event: "antrean_berubah" }, ({ payload }) => {
        const shopId = (payload as { shopId?: string } | undefined)?.shopId;
        if (!watched || (shopId && watched.has(shopId))) trigger();
      })
      .subscribe();

    const interval = setInterval(trigger, intervalMs);
    const onVisible = () => document.visibilityState === "visible" && trigger();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [shopKey, intervalMs]);
}
