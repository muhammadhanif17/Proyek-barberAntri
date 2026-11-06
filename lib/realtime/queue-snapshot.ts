"use client";

// Ambil ulang data antrean publik dari browser (dipakai setelah ada siaran real-time).

import type { QueueSummary } from "@/lib/queue";
import { createClient } from "@/lib/supabase/client";

export type ShopFlags = { isOpen: boolean; acceptOnline: boolean };

export async function fetchQueueSnapshot(shopIds?: string[]) {
  const supabase = createClient();
  const [summaryRes, flagsRes] = await Promise.all([
    supabase.rpc("queue_summary", shopIds ? { shop_ids: shopIds } : {}),
    shopIds
      ? supabase.from("barbershops").select("id, is_open, accept_online").in("id", shopIds)
      : supabase.from("barbershops").select("id, is_open, accept_online"),
  ]);
  if (summaryRes.error || flagsRes.error) return null;

  const summaries: Record<string, QueueSummary> = {};
  for (const row of summaryRes.data as {
    barbershop_id: string;
    waiting_count: number;
    serving_ticket_no: string | null;
    est_wait_min: number;
  }[]) {
    summaries[row.barbershop_id] = {
      waitingCount: row.waiting_count,
      servingTicketNo: row.serving_ticket_no,
      estWaitMin: row.est_wait_min,
    };
  }
  const flags: Record<string, ShopFlags> = {};
  for (const row of flagsRes.data) {
    flags[row.id] = { isOpen: row.is_open, acceptOnline: row.accept_online };
  }
  return { summaries, flags };
}
