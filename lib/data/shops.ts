import "server-only";

import { getCurrentUser } from "@/lib/auth/session";
import type { QueueSummary } from "@/lib/queue";
import { createClient } from "@/lib/supabase/server";

// Data barbershop untuk sisi pelanggan (boleh dibaca tamu, dijaga RLS).

export type ShopListItem = {
  id: string;
  name: string;
  initial: string;
  address: string;
  lat: number;
  lng: number;
  openTime: string;
  closeTime: string;
  isOpen: boolean;
  acceptOnline: boolean;
  rating: number;
  photoUrl: string | null;
  minPrice: number | null;
};

export type PublicService = {
  id: string;
  name: string;
  description: string;
  durationMin: number;
  price: number;
};

export type PublicBarber = {
  id: string;
  name: string;
  shiftText: string;
  isOnDuty: boolean;
};

export type ShopDetail = ShopListItem & {
  whatsapp: string | null;
  skipAfterMin: number;
  services: PublicService[];
  barbers: PublicBarber[];
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ShopRow = {
  id: string;
  name: string;
  initial: string;
  address: string;
  lat: number;
  lng: number;
  open_time: string;
  close_time: string;
  is_open: boolean;
  accept_online: boolean;
  rating_avg: number | string;
  photo_url: string | null;
  whatsapp?: string | null;
  skip_after_min?: number;
  services?: { price: number }[];
};

function toListItem(row: ShopRow): ShopListItem {
  const prices = (row.services ?? []).map((s) => s.price);
  return {
    id: row.id,
    name: row.name,
    initial: row.initial,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    openTime: row.open_time,
    closeTime: row.close_time,
    isOpen: row.is_open,
    acceptOnline: row.accept_online,
    rating: Number(row.rating_avg),
    photoUrl: row.photo_url,
    minPrice: prices.length ? Math.min(...prices) : null,
  };
}

const LIST_COLUMNS =
  "id, name, initial, address, lat, lng, open_time, close_time, is_open, accept_online, rating_avg, photo_url, services(price)";

/** Semua barbershop + harga mulai (dari layanan yang tampil). */
export async function getShops(): Promise<ShopListItem[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("barbershops").select(LIST_COLUMNS).order("name");
  return ((data ?? []) as ShopRow[]).map(toListItem);
}

/** Ringkasan antrean per barbershop (jumlah menunggu, yang dilayani, estimasi). */
export async function getQueueSummaries(shopIds?: string[]): Promise<Record<string, QueueSummary>> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("queue_summary", shopIds ? { shop_ids: shopIds } : {});
  const result: Record<string, QueueSummary> = {};
  for (const row of (data ?? []) as {
    barbershop_id: string;
    waiting_count: number;
    serving_ticket_no: string | null;
    est_wait_min: number;
  }[]) {
    result[row.barbershop_id] = {
      waitingCount: row.waiting_count,
      servingTicketNo: row.serving_ticket_no,
      estWaitMin: row.est_wait_min,
    };
  }
  return result;
}

/** Detail satu barbershop, atau null kalau tidak ada. */
export async function getShopDetail(id: string): Promise<ShopDetail | null> {
  if (!UUID_PATTERN.test(id)) return null;
  const supabase = await createClient();

  const { data: row } = await supabase
    .from("barbershops")
    .select(`${LIST_COLUMNS}, whatsapp, skip_after_min`)
    .eq("id", id)
    .maybeSingle();
  if (!row) return null;

  const [{ data: services }, { data: barbers }] = await Promise.all([
    supabase
      .from("services")
      .select("id, name, description, duration_min, price")
      .eq("barbershop_id", id)
      .eq("is_visible", true)
      .order("price")
      .order("name"),
    supabase.from("barbers").select("id, name, shift_text, is_on_duty").eq("barbershop_id", id).order("name"),
  ]);

  return {
    ...toListItem(row as ShopRow),
    whatsapp: (row as ShopRow).whatsapp ?? null,
    skipAfterMin: (row as ShopRow).skip_after_min ?? 10,
    services: (services ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      durationMin: s.duration_min,
      price: s.price,
    })),
    barbers: (barbers ?? []).map((b) => ({
      id: b.id,
      name: b.name,
      shiftText: b.shift_text,
      isOnDuty: b.is_on_duty,
    })),
  };
}

/** Status akun untuk halaman detail: tamu / pelanggan / mitra, dan favorit atau bukan. */
export async function getViewerForShop(shopId: string) {
  const user = await getCurrentUser();
  if (!user) return { role: null, isFavorite: false } as const;
  if (user.role !== "customer") return { role: user.role, isFavorite: false } as const;

  const supabase = await createClient();
  const { data } = await supabase
    .from("favorites")
    .select("barbershop_id")
    .eq("customer_id", user.id)
    .eq("barbershop_id", shopId)
    .maybeSingle();
  return { role: user.role, isFavorite: !!data } as const;
}
