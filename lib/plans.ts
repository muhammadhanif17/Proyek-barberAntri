// Paket langganan mitra. Harga belum ditentukan, jadi `price` dibiarkan null
// dan ditampilkan "Harga menyusul". Isi angkanya di sini kalau harga sudah ada.

export type PlanId = "starter" | "pro" | "bisnis";

export type Plan = {
  id: PlanId;
  name: string;
  /** Ringkasan satu baris untuk pilihan paket saat daftar. */
  summary: string;
  /** Rupiah per bulan; null = belum ditentukan. */
  price: number | null;
};

export const PLANS: Plan[] = [
  { id: "starter", name: "Starter", summary: "1 kapster, antrean online terbatas", price: null },
  { id: "pro", name: "Pro", summary: "Hingga 5 kapster, laporan harian", price: null },
  { id: "bisnis", name: "Bisnis", summary: "Multi-cabang, kapster tanpa batas", price: null },
];

export const PLAN_IDS = PLANS.map((plan) => plan.id);

export function planName(id: PlanId) {
  return PLANS.find((plan) => plan.id === id)?.name ?? id;
}

export function planPriceText(plan: Plan) {
  return plan.price === null ? "Harga menyusul" : `Rp${plan.price.toLocaleString("id-ID")}/bln`;
}
