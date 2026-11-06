// Membaca alamat dan kunci Supabase dari .env.local.
// Nilai NEXT_PUBLIC_* memang boleh terlihat di browser; keamanan data dijaga RLS.

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase belum diatur. Salin .env.example menjadi .env.local, isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, lalu jalankan ulang `npm run dev`.",
    );
  }

  return { url, key };
}
