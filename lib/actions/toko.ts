"use server";

// Server action untuk halaman mitra (Layanan & kapster, Pengaturan toko).
// Setiap aksi mengecek dulu bahwa pengguna adalah pemilik barbershop.
// RLS di database juga menolak perubahan pada barbershop orang lain.

import { refresh } from "next/cache";

import { getCurrentUser } from "@/lib/auth/session";
import {
  hasErrors,
  normalizePhone,
  validateAddress,
  validateLocation,
  validatePhone,
  validateShopName,
  type FormState,
} from "@/lib/validation";
import { parseRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export type ActionResult = { ok: true } | { ok: false; message: string };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PHOTO_BUCKET = "barbershop-photos";
const GENERIC_ERROR = "Belum berhasil disimpan. Coba lagi sebentar lagi.";

/** Klien Supabase + id barbershop milik pengguna. null kalau bukan pemilik. */
async function ownerContext() {
  const user = await getCurrentUser();
  if (!user || user.role !== "owner") return null;

  const supabase = await createClient();
  const { data: shop } = await supabase
    .from("barbershops")
    .select("id, photo_url")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!shop) return null;

  return { supabase, shopId: shop.id as string, photoUrl: shop.photo_url as string | null };
}

const NOT_OWNER_MESSAGE = "Kamu perlu masuk sebagai pemilik barbershop.";
const NOT_OWNER: ActionResult = { ok: false, message: NOT_OWNER_MESSAGE };

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

/** Angka bulat dalam rentang; NaN kalau kosong/tidak valid. */
function wholeNumber(value: string, min: number, max: number) {
  if (!/^\d+$/.test(value)) return Number.NaN;
  const n = Number(value);
  return n >= min && n <= max ? n : Number.NaN;
}

// ---------------------------------------------------------------- Layanan

export async function setServiceVisible(serviceId: string, visible: boolean): Promise<ActionResult> {
  const ctx = await ownerContext();
  if (!ctx) return NOT_OWNER;
  if (!UUID_PATTERN.test(serviceId)) return { ok: false, message: GENERIC_ERROR };

  const { data, error } = await ctx.supabase
    .from("services")
    .update({ is_visible: visible })
    .eq("id", serviceId)
    .eq("barbershop_id", ctx.shopId)
    .select("id");
  if (error || !data?.length) return { ok: false, message: GENERIC_ERROR };

  refresh();
  return { ok: true };
}

export async function updateServicePrice(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await ownerContext();
  if (!ctx) return { message: NOT_OWNER_MESSAGE };

  const serviceId = text(formData, "serviceId");
  const priceText = text(formData, "price");
  const price = parseRupiah(priceText);
  const values = { price: priceText };

  if (!priceText) return { errors: { price: "Harga belum diisi." }, values };
  if (!Number.isFinite(price) || price > 10_000_000) {
    return { errors: { price: "Harga belum benar, contoh: 35000." }, values };
  }
  if (!UUID_PATTERN.test(serviceId)) return { message: GENERIC_ERROR, values };

  const { data, error } = await ctx.supabase
    .from("services")
    .update({ price })
    .eq("id", serviceId)
    .eq("barbershop_id", ctx.shopId)
    .select("id");
  if (error || !data?.length) return { message: GENERIC_ERROR, values };

  refresh();
  return { success: true };
}

export async function addService(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await ownerContext();
  if (!ctx) return { message: NOT_OWNER_MESSAGE };

  const name = text(formData, "name");
  const description = text(formData, "description");
  const durationText = text(formData, "duration");
  const priceText = text(formData, "price");
  const duration = wholeNumber(durationText, 5, 480);
  const price = parseRupiah(priceText);
  const values = { name, description, duration: durationText, price: priceText };

  const errors = {
    name: !name
      ? "Nama layanan belum diisi."
      : name.length < 2 || name.length > 60
        ? "Nama layanan 2–60 karakter."
        : undefined,
    description: description.length > 200 ? "Deskripsi maksimal 200 karakter." : undefined,
    duration: !durationText
      ? "Durasi belum diisi."
      : Number.isNaN(duration)
        ? "Durasi 5–480 menit."
        : undefined,
    price: !priceText
      ? "Harga belum diisi."
      : !Number.isFinite(price) || price > 10_000_000
        ? "Harga belum benar, contoh: 35000."
        : undefined,
  };
  if (hasErrors(errors)) return { errors, values };

  const { error } = await ctx.supabase.from("services").insert({
    barbershop_id: ctx.shopId,
    name,
    description,
    duration_min: duration,
    price,
    is_visible: true,
  });
  if (error) return { message: GENERIC_ERROR, values };

  refresh();
  return { success: true };
}

// ---------------------------------------------------------------- Kapster

export async function setBarberOnDuty(barberId: string, onDuty: boolean): Promise<ActionResult> {
  const ctx = await ownerContext();
  if (!ctx) return NOT_OWNER;
  if (!UUID_PATTERN.test(barberId)) return { ok: false, message: GENERIC_ERROR };

  const { data, error } = await ctx.supabase
    .from("barbers")
    .update({ is_on_duty: onDuty })
    .eq("id", barberId)
    .eq("barbershop_id", ctx.shopId)
    .select("id");
  if (error || !data?.length) return { ok: false, message: GENERIC_ERROR };

  refresh();
  return { ok: true };
}

export async function addBarber(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await ownerContext();
  if (!ctx) return { message: NOT_OWNER_MESSAGE };

  const name = text(formData, "name");
  const shiftText = text(formData, "shift");
  const values = { name, shift: shiftText };

  const errors = {
    name: !name ? "Nama kapster belum diisi." : name.length > 40 ? "Nama maksimal 40 karakter." : undefined,
    shift: shiftText.length > 40 ? "Jadwal maksimal 40 karakter." : undefined,
  };
  if (hasErrors(errors)) return { errors, values };

  const { error } = await ctx.supabase.from("barbers").insert({
    barbershop_id: ctx.shopId,
    name,
    shift_text: shiftText,
    is_on_duty: true,
  });
  if (error) return { message: GENERIC_ERROR, values };

  refresh();
  return { success: true };
}

// ---------------------------------------------------------------- Aturan antrean

export async function saveQueueRules(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await ownerContext();
  if (!ctx) return { message: NOT_OWNER_MESSAGE };

  const maxText = text(formData, "maxOnlineQueue");
  const skipText = text(formData, "skipAfterMin");
  const closeText = text(formData, "closeQueueBeforeMin");
  const maxOnlineQueue = wholeNumber(maxText, 0, 500);
  const skipAfterMin = wholeNumber(skipText, 1, 120);
  const closeQueueBeforeMin = wholeNumber(closeText, 0, 240);
  const values = { maxOnlineQueue: maxText, skipAfterMin: skipText, closeQueueBeforeMin: closeText };

  const errors = {
    maxOnlineQueue: Number.isNaN(maxOnlineQueue) ? "Isi angka 0–500 (0 = tidak menerima online)." : undefined,
    skipAfterMin: Number.isNaN(skipAfterMin) ? "Isi angka 1–120 menit." : undefined,
    closeQueueBeforeMin: Number.isNaN(closeQueueBeforeMin) ? "Isi angka 0–240 menit." : undefined,
  };
  if (hasErrors(errors)) return { errors, values };

  const { data, error } = await ctx.supabase
    .from("barbershops")
    .update({
      max_online_queue: maxOnlineQueue,
      skip_after_min: skipAfterMin,
      close_queue_before_min: closeQueueBeforeMin,
    })
    .eq("id", ctx.shopId)
    .select("id");
  if (error || !data?.length) return { message: GENERIC_ERROR, values };

  refresh();
  return { success: true, values };
}

// ---------------------------------------------------------------- Pengaturan toko

export async function setShopOpen(open: boolean): Promise<ActionResult> {
  const ctx = await ownerContext();
  if (!ctx) return NOT_OWNER;

  const { data, error } = await ctx.supabase
    .from("barbershops")
    .update({ is_open: open })
    .eq("id", ctx.shopId)
    .select("id");
  if (error || !data?.length) return { ok: false, message: GENERIC_ERROR };

  refresh();
  return { ok: true };
}

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function saveShopProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const ctx = await ownerContext();
  if (!ctx) return { message: NOT_OWNER_MESSAGE };

  const name = text(formData, "name");
  const whatsapp = normalizePhone(text(formData, "whatsapp"));
  const openTime = text(formData, "openTime");
  const closeTime = text(formData, "closeTime");
  const address = text(formData, "address");
  const lat = Number(text(formData, "lat") || Number.NaN);
  const lng = Number(text(formData, "lng") || Number.NaN);
  const values = { name, whatsapp, openTime, closeTime, address };

  const errors = {
    name: validateShopName(name),
    whatsapp: validatePhone(whatsapp, "Nomor WhatsApp"),
    openTime: TIME_PATTERN.test(openTime) ? undefined : "Isi jam buka, contoh 09:00.",
    closeTime: !TIME_PATTERN.test(closeTime)
      ? "Isi jam tutup, contoh 21:00."
      : closeTime === openTime
        ? "Jam tutup tidak boleh sama dengan jam buka."
        : undefined,
    address: validateAddress(address),
    location: validateLocation(lat, lng),
  };
  if (hasErrors(errors)) return { errors, values };

  const { data, error } = await ctx.supabase
    .from("barbershops")
    .update({ name, whatsapp, open_time: openTime, close_time: closeTime, address, lat, lng })
    .eq("id", ctx.shopId)
    .select("id");
  if (error || !data?.length) return { message: GENERIC_ERROR, values };

  refresh();
  return { success: true, values };
}

/**
 * Simpan foto yang sudah diunggah browser ke Supabase Storage.
 * `path` harus berada di folder barbershop milik pengguna.
 */
export async function saveShopPhoto(path: string): Promise<ActionResult> {
  const ctx = await ownerContext();
  if (!ctx) return NOT_OWNER;

  const validPath = new RegExp(`^${ctx.shopId}/[\\w-]+\\.(jpg|jpeg|png|webp)$`, "i");
  if (!validPath.test(path)) return { ok: false, message: GENERIC_ERROR };

  const storage = ctx.supabase.storage.from(PHOTO_BUCKET);
  const { data: publicUrl } = storage.getPublicUrl(path);

  const { data, error } = await ctx.supabase
    .from("barbershops")
    .update({ photo_url: publicUrl.publicUrl })
    .eq("id", ctx.shopId)
    .select("id");
  if (error || !data?.length) return { ok: false, message: GENERIC_ERROR };

  // Hapus foto lama (kalau ada di bucket kita) supaya penyimpanan tidak penuh.
  const marker = `/storage/v1/object/public/${PHOTO_BUCKET}/`;
  if (ctx.photoUrl?.includes(marker)) {
    const oldPath = ctx.photoUrl.split(marker)[1];
    if (oldPath && oldPath !== path && oldPath.startsWith(`${ctx.shopId}/`)) {
      await storage.remove([oldPath]);
    }
  }

  refresh();
  return { ok: true };
}
