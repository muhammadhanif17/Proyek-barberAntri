import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { routeRedirect, type Role } from "@/lib/auth/routes";
import { getSupabaseEnv } from "@/lib/supabase/env";

// Proxy (dulu "middleware") jalan sebelum setiap halaman dibuka:
// 1. Menyegarkan sesi login Supabase supaya tidak tiba-tiba keluar.
// 2. Mengarahkan pengguna sesuai aturan di lib/auth/routes.ts
//    (mis. tamu yang membuka /antrean diarahkan ke /masuk).
export async function proxy(request: NextRequest) {
  const { url, key } = getSupabaseEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        for (const [name, value] of Object.entries(headers ?? {})) {
          response.headers.set(name, value);
        }
      },
    },
  });

  // Penting: panggil sebelum apa pun supaya sesi yang kedaluwarsa diperbarui.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  // Peran dibaca dari data akun di token (cepat, tanpa query database).
  // Data ini bisa diubah pemilik akun sendiri, jadi hanya dipakai untuk
  // mengarahkan halaman; layout mitra dan RLS tetap mengecek peran asli.
  const role: Role | null = claims
    ? claims.user_metadata?.role === "owner"
      ? "owner"
      : "customer"
    : null;

  const target = routeRedirect(request.nextUrl.pathname, role);
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Bawa juga cookie sesi yang baru diperbarui.
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  matcher: [
    // Semua halaman, kecuali file statis (gambar, ikon, file build Next.js).
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
