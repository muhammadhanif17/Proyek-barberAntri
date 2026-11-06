import type { AuthError } from "@supabase/supabase-js";

/** Hasil dari server action form: pesan error per kolom, pesan umum, dan isian sebelumnya. */
export type FormState = {
  errors?: Partial<Record<string, string>>;
  message?: string;
  success?: boolean;
  values?: Record<string, string>;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

export function field(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim();
}

export function validateEmail(email: string) {
  if (!email) return "Email belum diisi.";
  if (!EMAIL_PATTERN.test(email)) return "Format email belum benar, contoh: nama@email.com.";
  return undefined;
}

export function validateNewPassword(password: string) {
  if (!password) return "Kata sandi belum diisi.";
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter.`;
  }
  return undefined;
}

/** Rapikan nomor HP Indonesia: buang spasi/tanda hubung, ubah +62/62 jadi 0. */
export function normalizePhone(phone: string) {
  const digits = phone.replace(/[\s-]/g, "");
  if (digits.startsWith("+62")) return `0${digits.slice(3)}`;
  if (digits.startsWith("62")) return `0${digits.slice(2)}`;
  return digits;
}

export function validatePhone(phone: string, label = "Nomor HP") {
  if (!phone) return `${label} belum diisi.`;
  if (!/^08\d{8,11}$/.test(phone)) return `${label} belum benar, contoh: 0812 3456 7890.`;
  return undefined;
}

export function validateName(name: string, label = "Nama") {
  if (!name) return `${label} belum diisi.`;
  if (name.length > 60) return `${label} terlalu panjang (maksimal 60 karakter).`;
  return undefined;
}

export function validateShopName(name: string) {
  if (!name) return "Nama barbershop belum diisi.";
  if (name.length < 2) return "Nama barbershop terlalu pendek.";
  if (name.length > 60) return "Nama barbershop terlalu panjang (maksimal 60 karakter).";
  return undefined;
}

export function validateAddress(address: string) {
  if (!address) return "Alamat belum diisi.";
  if (address.length < 5) return "Alamat terlalu pendek. Tulis jalan, nomor, dan kota.";
  if (address.length > 200) return "Alamat terlalu panjang (maksimal 200 karakter).";
  return undefined;
}

export function validateLocation(lat: number, lng: number) {
  const valid = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
  return valid ? undefined : "Tentukan lokasi barbershop di peta.";
}

export function hasErrors(errors: Record<string, string | undefined>) {
  return Object.values(errors).some(Boolean);
}

/** Ubah pesan error Supabase Auth (bahasa Inggris) jadi kalimat yang ramah. */
export function authErrorMessage(error: AuthError) {
  switch (error.code) {
    case "invalid_credentials":
      return "Email atau kata sandi salah. Coba cek lagi ya.";
    case "email_not_confirmed":
      return "Email belum dikonfirmasi. Cek kotak masuk emailmu dulu.";
    case "user_already_exists":
    case "email_exists":
      return "Email ini sudah terdaftar. Silakan masuk.";
    case "weak_password":
      return `Kata sandi terlalu lemah. Pakai minimal ${MIN_PASSWORD_LENGTH} karakter.`;
    case "same_password":
      return "Kata sandi baru harus berbeda dari kata sandi lama.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.";
    case "session_not_found":
    case "session_expired":
      return "Sesi sudah berakhir. Minta tautan atur ulang kata sandi yang baru.";
    default:
      return "Ada kendala saat menghubungi server. Coba lagi sebentar lagi.";
  }
}

/** Hanya izinkan tujuan pengalihan di dalam aplikasi ini (mencegah dialihkan ke situs lain). */
export function safeNextPath(next: string | null | undefined, fallback: string) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
}
