import "server-only";

import { cache } from "react";

import { getCurrentUser } from "@/lib/auth/session";
import { OWNER_TICKET_COLUMNS, type OwnerTicket, todayWib, toOwnerTickets } from "@/lib/queue";
import type { PlanId } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";

export type ShopService = {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  price: number;
  isVisible: boolean;
};

export type ShopBarber = {
  id: string;
  name: string;
  shiftText: string;
  isOnDuty: boolean;
};

export type OwnerShopDetail = {
  id: string;
  name: string;
  initial: string;
  address: string;
  lat: number;
  lng: number;
  whatsapp: string | null;
  openTime: string;
  closeTime: string;
  isOpen: boolean;
  acceptOnline: boolean;
  maxOnlineQueue: number;
  skipAfterMin: number;
  closeQueueBeforeMin: number;
  plan: PlanId;
  photoUrl: string | null;
  services: ShopService[];
  barbers: ShopBarber[];
};

/**
 * Barbershop milik mitra yang sedang masuk, lengkap dengan layanan & kapster.
 * null kalau bukan mitra atau belum punya barbershop. RLS memastikan mitra
 * hanya bisa membaca layanan tersembunyi miliknya sendiri.
 */
export const getOwnerShopDetail = cache(async (): Promise<OwnerShopDetail | null> => {
  const user = await getCurrentUser();
  if (!user || user.role !== "owner") return null;

  const supabase = await createClient();
  const { data: shop } = await supabase
    .from("barbershops")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!shop) return null;

  const [{ data: services }, { data: barbers }] = await Promise.all([
    supabase
      .from("services")
      .select("id, name, description, duration_min, price, is_visible")
      .eq("barbershop_id", shop.id)
      .order("price")
      .order("name"),
    supabase
      .from("barbers")
      .select("id, name, shift_text, is_on_duty")
      .eq("barbershop_id", shop.id)
      .order("name"),
  ]);

  return {
    id: shop.id,
    name: shop.name,
    initial: shop.initial,
    address: shop.address,
    lat: shop.lat,
    lng: shop.lng,
    whatsapp: shop.whatsapp,
    openTime: shop.open_time,
    closeTime: shop.close_time,
    isOpen: shop.is_open,
    acceptOnline: shop.accept_online,
    maxOnlineQueue: shop.max_online_queue,
    skipAfterMin: shop.skip_after_min,
    closeQueueBeforeMin: shop.close_queue_before_min,
    plan: shop.plan,
    photoUrl: shop.photo_url,
    services: (services ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      durationMin: s.duration_min,
      price: s.price,
      isVisible: s.is_visible,
    })),
    barbers: (barbers ?? []).map((b) => ({
      id: b.id,
      name: b.name,
      shiftText: b.shift_text,
      isOnDuty: b.is_on_duty,
    })),
  };
});

/** Semua tiket hari ini di barbershop milik mitra (RLS: hanya pemiliknya). */
export async function getOwnerTicketsToday(shopId: string): Promise<OwnerTicket[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("queue_tickets")
    .select(OWNER_TICKET_COLUMNS)
    .eq("barbershop_id", shopId)
    .eq("queue_date", todayWib())
    .order("created_at");
  return toOwnerTickets(data);
}
