// Aturan & tampilan antrean yang dipakai di sisi pelanggan dan mitra.
// Aman dipakai di server maupun browser.

import type { LatLng } from "./geo";

export type QueueSummary = {
  waitingCount: number;
  servingTicketNo: string | null;
  estWaitMin: number;
};

export const EMPTY_SUMMARY: QueueSummary = { waitingCount: 0, servingTicketNo: null, estWaitMin: 0 };

/** Hasil fungsi database my_active_ticket(). */
export type MyTicket = {
  id: string;
  ticketNo: string;
  status: "waiting" | "called" | "serving";
  shopId: string;
  shopName: string;
  address: string;
  lat: number;
  lng: number;
  serviceName: string;
  price: number;
  durationMin: number;
  barberName: string | null;
  note: string | null;
  createdAt: string;
  calledAt: string | null;
  aheadAtTake: number;
  peopleAhead: number;
  estWaitMin: number;
  servingTicketNo: string | null;
};

export type CrowdLevel = "sepi" | "sedang" | "ramai" | "tutup";

/** Level keramaian: Sepi 0–2 menunggu, Sedang 3–5, Ramai 6+, Tutup kalau toko tutup. */
export function crowdLevel(waitingCount: number, isOpen: boolean): CrowdLevel {
  if (!isOpen) return "tutup";
  if (waitingCount <= 2) return "sepi";
  if (waitingCount <= 5) return "sedang";
  return "ramai";
}

export const CROWD_LABEL: Record<CrowdLevel, string> = {
  sepi: "Sepi",
  sedang: "Sedang",
  ramai: "Ramai",
  tutup: "Tutup",
};

/** Kelas Tailwind untuk badge keramaian. */
export const CROWD_BADGE: Record<CrowdLevel, string> = {
  sepi: "bg-success-soft text-success-text",
  sedang: "bg-warning-soft text-warning-text",
  ramai: "bg-danger-soft text-danger-text",
  tutup: "bg-border text-muted-foreground",
};

/** Warna pin peta (variabel CSS dari globals.css). */
export const CROWD_COLOR: Record<CrowdLevel, string> = {
  sepi: "var(--success)",
  sedang: "var(--warning)",
  ramai: "var(--danger)",
  tutup: "var(--muted-text)",
};

/** Jarak garis lurus dalam km (rumus haversine). */
export function distanceKm(a: LatLng, b: LatLng) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** 0.62 -> "0,6 km", 0.08 -> "80 m" */
export function formatDistance(km: number) {
  if (km < 0.1) return `${Math.round(km * 1000)} m`;
  return `${km.toLocaleString("id-ID", { maximumFractionDigits: 1 })} km`;
}

/** 35000 -> "Rp35rb" */
export function formatPriceShort(price: number) {
  return price >= 1000 ? `Rp${Math.round(price / 1000)}rb` : `Rp${price}`;
}

export function formatRating(rating: number) {
  return rating > 0 ? rating.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : "Baru";
}

export function directionsUrl(lat: number, lng: number) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/** "0812 3456 7890" -> "https://wa.me/6281234567890" */
export function whatsappUrl(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const intl = digits.startsWith("0") ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}`;
}

/** Tanggal hari ini di WIB, format YYYY-MM-DD (sama dengan queue_date di database). */
export function todayWib() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

/** ISO -> "19.32" (WIB) */
export function formatClock(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** ISO -> "24 Okt 2026" */
export function formatShortDate(iso: string) {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(iso));
}

/** Pesan Bahasa Indonesia untuk kode error dari fungsi antrean di database. */
const QUEUE_ERRORS: Record<string, string> = {
  not_logged_in: "Masuk dulu untuk ambil antrean.",
  not_customer: "Akun mitra tidak bisa ambil antrean. Masuk dengan akun pelanggan ya.",
  shop_not_found: "Barbershop tidak ditemukan.",
  shop_closed: "Barbershop sedang tutup, jadi belum bisa antre.",
  online_paused: "Antrean online sedang dijeda oleh barbershop. Coba lagi nanti.",
  queue_closing: "Antrean online sudah ditutup karena barbershop hampir tutup.",
  queue_full: "Antrean online hari ini sudah penuh.",
  invalid_service: "Layanan ini sudah tidak tersedia. Pilih layanan lain ya.",
  invalid_barber: "Kapster ini sedang libur. Pilih kapster lain ya.",
  active_ticket_exists: "Kamu masih punya antrean aktif.",
  not_owner: "Kamu perlu masuk sebagai pemilik barbershop.",
};

export function queueErrorCode(message: string | undefined | null) {
  const code = (message ?? "").trim();
  return code in QUEUE_ERRORS ? code : null;
}

export function queueErrorMessage(message: string | undefined | null) {
  const code = queueErrorCode(message);
  return code ? QUEUE_ERRORS[code] : "Ada kendala saat menghubungi server. Coba lagi sebentar lagi.";
}

// ---------------------------------------------------------------- Tiket untuk dashboard mitra

export type OwnerTicket = {
  id: string;
  ticketNo: string;
  customerName: string;
  source: "app" | "walkin";
  status: "waiting" | "called" | "serving" | "done" | "skipped" | "cancelled";
  createdAt: string;
  calledAt: string | null;
  note: string | null;
  serviceName: string;
  durationMin: number;
  barberName: string | null;
};

export const OWNER_TICKET_COLUMNS =
  "id, ticket_no, customer_name, source, status, created_at, called_at, note, services(name, duration_min), barbers(name)";

type Row = {
  id: string;
  ticket_no: string;
  customer_name: string;
  source: OwnerTicket["source"];
  status: OwnerTicket["status"];
  created_at: string;
  called_at: string | null;
  note: string | null;
  services: { name: string; duration_min: number } | { name: string; duration_min: number }[] | null;
  barbers: { name: string } | { name: string }[] | null;
};

const one = <T,>(value: T | T[] | null): T | null => (Array.isArray(value) ? (value[0] ?? null) : value);

export function toOwnerTicket(row: Row): OwnerTicket {
  const service = one(row.services);
  const barber = one(row.barbers);
  return {
    id: row.id,
    ticketNo: row.ticket_no,
    customerName: row.customer_name || "Pelanggan",
    source: row.source,
    status: row.status,
    createdAt: row.created_at,
    calledAt: row.called_at,
    note: row.note,
    serviceName: service?.name ?? "Layanan",
    durationMin: service?.duration_min ?? 30,
    barberName: barber?.name ?? null,
  };
}

export function toOwnerTickets(rows: unknown) {
  return ((rows ?? []) as Row[]).map(toOwnerTicket);
}
