import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/session";
import { planName, type PlanId } from "@/lib/plans";
import type { MyTicket } from "@/lib/queue";
import { createClient } from "@/lib/supabase/server";

// Data kecil untuk rangka halaman (sidebar & top bar).

export type ActiveTicket = {
  ticketNo: string;
  shopName: string;
  peopleAhead: number;
  called: boolean;
};

/** Tiket aktif pelanggan yang sedang masuk (menunggu/dipanggil/dilayani), atau null. */
export const getActiveTicket = cache(async (): Promise<ActiveTicket | null> => {
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return null;

  const supabase = await createClient();
  const { data } = await supabase.rpc("my_active_ticket");
  const ticket = data as MyTicket | null;
  if (!ticket) return null;

  return {
    ticketNo: ticket.ticketNo,
    shopName: ticket.shopName,
    peopleAhead: ticket.peopleAhead,
    called: ticket.status !== "waiting",
  };
});

export type OwnerShop = {
  name: string;
  plan: PlanId;
  isOpen: boolean;
};

/** Barbershop milik mitra yang sedang masuk, atau null kalau belum mendaftarkan toko. */
export const getOwnerShop = cache(async (): Promise<OwnerShop | null> => {
  const user = await getCurrentUser();
  if (!user || user.role !== "owner") return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("barbershops")
    .select("name, plan, is_open")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!data) return null;

  return { name: data.name, plan: data.plan, isOpen: data.is_open };
});

export function shopStatusText(shop: OwnerShop | null) {
  if (!shop) return "Lengkapi pendaftaran barbershop";
  return `Paket ${planName(shop.plan)} · ${shop.isOpen ? "Buka" : "Tutup"}`;
}
