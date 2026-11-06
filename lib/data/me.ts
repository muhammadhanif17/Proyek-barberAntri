import "server-only";

import { getCurrentUser } from "@/lib/auth/session";
import type { MyTicket } from "@/lib/queue";
import { createClient } from "@/lib/supabase/server";

// Data pribadi pelanggan yang sedang masuk (dijaga RLS & fungsi database).

export async function getMyActiveTicket(): Promise<MyTicket | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return null;
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_active_ticket");
  return (data as MyTicket | null) ?? null;
}

export type NotifyPrefs = { notifyNear: boolean; notifyCalled: boolean; notifyPromo: boolean };

export type MyProfile = {
  name: string;
  phone: string | null;
  email: string | null;
  memberSince: string;
  prefs: NotifyPrefs;
};

export async function getMyProfile(): Promise<MyProfile | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("name, phone, created_at, notify_near, notify_called, notify_promo")
    .eq("id", user.id)
    .maybeSingle();
  if (!data) return null;
  return {
    name: data.name || user.name,
    phone: data.phone,
    email: user.email,
    memberSince: data.created_at,
    prefs: {
      notifyNear: data.notify_near ?? true,
      notifyCalled: data.notify_called ?? true,
      notifyPromo: data.notify_promo ?? false,
    },
  };
}

export type HistoryItem = {
  ticketId: string;
  ticketNo: string;
  shopId: string;
  shopName: string;
  serviceName: string;
  price: number;
  finishedAt: string;
  stars: number | null;
  comment: string | null;
};

export async function getMyHistory(): Promise<HistoryItem[]> {
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return [];
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_history");
  return (data as HistoryItem[] | null) ?? [];
}

export type FavoriteShop = { id: string; name: string; address: string };

export async function getMyFavorites(): Promise<FavoriteShop[]> {
  const user = await getCurrentUser();
  if (!user || user.role !== "customer") return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("favorites")
    .select("barbershops(id, name, address)")
    .eq("customer_id", user.id);
  return (data ?? [])
    .map((row) => (Array.isArray(row.barbershops) ? row.barbershops[0] : row.barbershops))
    .filter((shop): shop is FavoriteShop => !!shop);
}
