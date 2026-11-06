import { NextResponse, type NextRequest } from "next/server";

import { safeNextPath } from "@/lib/validation";
import { createClient } from "@/lib/supabase/server";

// Tujuan tautan email dengan template BAWAAN Supabase (juga untuk login
// Google kalau diaktifkan). Tautan membawa "code" yang hanya bisa ditukar di browser yang sama
// dengan yang meminta tautan. Template BarberAntri memakai /auth/confirm.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"), "/peta");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(next, origin));
    }
    console.error(`[auth/callback] tukar kode gagal: ${error.code ?? error.message}`);
  } else if (searchParams.get("error_code")) {
    console.error(`[auth/callback] tautan ditolak Supabase: ${searchParams.get("error_code")}`);
  }

  // Tautan kedaluwarsa, sudah dipakai, atau dibuka di browser lain.
  const fallback = next === "/atur-sandi" ? "/lupa-sandi?error=tautan" : "/masuk?error=tautan";
  return NextResponse.redirect(new URL(fallback, origin));
}
