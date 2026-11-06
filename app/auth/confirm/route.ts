import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { safeNextPath } from "@/lib/validation";
import { createClient } from "@/lib/supabase/server";

// Tujuan tautan dari email Supabase yang memakai template BarberAntri
// (lihat supabase/templates/). Tautan membawa `token_hash` yang diverifikasi
// langsung di server, jadi tetap bisa dibuka di browser/perangkat lain.
//   contoh: /auth/confirm?token_hash=...&type=recovery&next=/atur-sandi
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeNextPath(searchParams.get("next"), "/peta");

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
    // Hanya kode error yang dicatat (tanpa token), untuk membantu mencari masalah.
    console.error(`[auth/confirm] verifikasi tautan gagal: ${error.code ?? error.message}`);
  }

  const fallback = type === "recovery" ? "/lupa-sandi?error=tautan" : "/masuk?error=tautan";
  return NextResponse.redirect(new URL(fallback, origin));
}
