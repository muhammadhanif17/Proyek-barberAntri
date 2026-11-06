"use server";

// Server action antrean untuk pelanggan & mitra. Aturan bisnis utamanya ada di
// fungsi database (supabase/migrations/20261108000001_antrean.sql) dan RLS;
// di sini hanya validasi isian, pemanggilan, dan pesan error yang ramah.

import { refresh } from "next/cache";

import { getCurrentUser } from "@/lib/auth/session";
import {
  hasErrors,
  normalizePhone,
  validateName,
  validatePhone,
  type FormState,
} from "@/lib/validation";
import { queueErrorCode, queueErrorMessage } from "@/lib/queue";
import { createClient } from "@/lib/supabase/server";

export type QueueActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; code: string | null; message: string };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GENERIC = "Ada kendala saat menghubungi server. Coba lagi sebentar lagi.";

function fail(message: string | null | undefined): { ok: false; code: string | null; message: string } {
  return { ok: false, code: queueErrorCode(message), message: queueErrorMessage(message) };
}

// ======================================================= PELANGGAN

export async function takeTicket(input: {
  shopId: string;
  serviceId: string;
  barberId: string | null;
  note: string;
  replace: boolean;
}): Promise<QueueActionResult<{ id: string; ticketNo: string }>> {
  if (!UUID_PATTERN.test(input.shopId) || !UUID_PATTERN.test(input.serviceId)) {
    return { ok: false, code: "invalid_service", message: "Pilih layanan dulu ya." };
  }
  if (input.barberId && !UUID_PATTERN.test(input.barberId)) {
    return { ok: false, code: "invalid_barber", message: "Pilih kapster dulu ya." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("take_ticket", {
    p_shop: input.shopId,
    p_service: input.serviceId,
    p_barber: input.barberId,
    p_note: input.note.slice(0, 200),
    p_replace: input.replace,
  });
  if (error) return fail(error.message);

  refresh();
  return { ok: true, data: data as { id: string; ticketNo: string } };
}

export async function cancelMyTicket(ticketId: string): Promise<QueueActionResult> {
  if (!UUID_PATTERN.test(ticketId)) return { ok: false, code: null, message: GENERIC };
  const user = await getCurrentUser();
  if (!user) return fail("not_logged_in");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("queue_tickets")
    .update({ status: "cancelled", finished_at: new Date().toISOString() })
    .eq("id", ticketId)
    .eq("customer_id", user.id)
    .in("status", ["waiting", "called"])
    .select("id");
  if (error || !data?.length) {
    return { ok: false, code: null, message: "Tiket ini sudah tidak bisa dibatalkan." };
  }

  refresh();
  return { ok: true };
}

export async function finishMyTicket(ticketId: string): Promise<QueueActionResult> {
  if (!UUID_PATTERN.test(ticketId)) return { ok: false, code: null, message: GENERIC };
  const supabase = await createClient();
  const { error } = await supabase.rpc("finish_my_ticket", { p_ticket: ticketId });
  if (error) return fail(error.message);
  refresh();
  return { ok: true };
}

export async function submitReview(input: {
  ticketId: string;
  shopId: string;
  stars: number;
  comment: string;
}): Promise<QueueActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("not_logged_in");
  if (!UUID_PATTERN.test(input.ticketId) || !UUID_PATTERN.test(input.shopId)) {
    return { ok: false, code: null, message: GENERIC };
  }
  const stars = Math.round(input.stars);
  if (stars < 1 || stars > 5) return { ok: false, code: null, message: "Pilih 1 sampai 5 bintang ya." };

  const supabase = await createClient();
  const { error } = await supabase.from("reviews").insert({
    ticket_id: input.ticketId,
    barbershop_id: input.shopId,
    customer_id: user.id,
    stars,
    comment: input.comment.trim().slice(0, 500) || null,
  });
  if (error) {
    return {
      ok: false,
      code: null,
      message: error.code === "23505" ? "Kunjungan ini sudah kamu beri nilai." : "Ulasan belum bisa dikirim. Coba lagi ya.",
    };
  }

  refresh();
  return { ok: true };
}

export async function setFavorite(shopId: string, favorite: boolean): Promise<QueueActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("not_logged_in");
  if (user.role !== "customer") return fail("not_customer");
  if (!UUID_PATTERN.test(shopId)) return { ok: false, code: null, message: GENERIC };

  const supabase = await createClient();
  const { error } = favorite
    ? await supabase
        .from("favorites")
        .upsert({ customer_id: user.id, barbershop_id: shopId }, { ignoreDuplicates: true })
    : await supabase.from("favorites").delete().eq("customer_id", user.id).eq("barbershop_id", shopId);
  if (error) return { ok: false, code: null, message: GENERIC };

  refresh();
  return { ok: true };
}

export async function updateMyProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: queueErrorMessage("not_logged_in") };

  const name = String(formData.get("name") ?? "").trim();
  const phone = normalizePhone(String(formData.get("phone") ?? "").trim());
  const values = { name, phone };

  const errors = { name: validateName(name, "Nama panggilan"), phone: validatePhone(phone) };
  if (hasErrors(errors)) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ name, phone }).eq("id", user.id);
  if (error) return { message: GENERIC, values };

  refresh();
  return { success: true, values };
}

const NOTIFY_KEYS = ["notify_near", "notify_called", "notify_promo"] as const;
export type NotifyKey = (typeof NOTIFY_KEYS)[number];

export async function setNotifyPreference(key: NotifyKey, value: boolean): Promise<QueueActionResult> {
  const user = await getCurrentUser();
  if (!user) return fail("not_logged_in");
  if (!NOTIFY_KEYS.includes(key)) return { ok: false, code: null, message: GENERIC };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ [key]: value }).eq("id", user.id);
  if (error) return { ok: false, code: null, message: GENERIC };
  return { ok: true };
}

// ======================================================= MITRA

async function ownerShopId() {
  const user = await getCurrentUser();
  if (!user || user.role !== "owner") return null;
  const supabase = await createClient();
  const { data } = await supabase.from("barbershops").select("id").eq("owner_id", user.id).maybeSingle();
  return data ? { supabase, shopId: data.id as string } : null;
}

export async function callNext(): Promise<QueueActionResult<{ called: string | null }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("call_next");
  if (error) return fail(error.message);
  refresh();
  return { ok: true, data: data as { called: string | null } };
}

/** "Panggil ulang": perbarui waktu panggil supaya pelanggan diberi tahu lagi. */
export async function recallTicket(ticketId: string): Promise<QueueActionResult> {
  const ctx = await ownerShopId();
  if (!ctx) return fail("not_owner");
  if (!UUID_PATTERN.test(ticketId)) return { ok: false, code: null, message: GENERIC };

  const { data, error } = await ctx.supabase
    .from("queue_tickets")
    .update({ called_at: new Date().toISOString() })
    .eq("id", ticketId)
    .eq("barbershop_id", ctx.shopId)
    .in("status", ["called", "serving"])
    .select("id");
  if (error || !data?.length) return { ok: false, code: null, message: GENERIC };
  return { ok: true };
}

export async function skipTicket(ticketId: string): Promise<QueueActionResult> {
  const ctx = await ownerShopId();
  if (!ctx) return fail("not_owner");
  if (!UUID_PATTERN.test(ticketId)) return { ok: false, code: null, message: GENERIC };

  const { data, error } = await ctx.supabase
    .from("queue_tickets")
    .update({ status: "skipped", finished_at: new Date().toISOString() })
    .eq("id", ticketId)
    .eq("barbershop_id", ctx.shopId)
    .in("status", ["waiting", "called", "serving"])
    .select("id");
  if (error || !data?.length) return { ok: false, code: null, message: GENERIC };
  refresh();
  return { ok: true };
}

export async function addWalkin(_prev: FormState, formData: FormData): Promise<FormState> {
  const serviceId = String(formData.get("serviceId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const values = { name, serviceId };

  const errors = {
    serviceId: UUID_PATTERN.test(serviceId) ? undefined : "Pilih layanan dulu.",
    name: name.length > 60 ? "Nama maksimal 60 karakter." : undefined,
  };
  if (hasErrors(errors)) return { errors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_walkin", { p_service: serviceId, p_name: name || null });
  if (error) return { message: queueErrorMessage(error.message), values };

  refresh();
  return { success: true, message: (data as { ticketNo: string }).ticketNo };
}

export async function setAcceptOnline(accept: boolean): Promise<QueueActionResult> {
  const ctx = await ownerShopId();
  if (!ctx) return fail("not_owner");
  const { data, error } = await ctx.supabase
    .from("barbershops")
    .update({ accept_online: accept })
    .eq("id", ctx.shopId)
    .select("id");
  if (error || !data?.length) return { ok: false, code: null, message: GENERIC };
  refresh();
  return { ok: true };
}
