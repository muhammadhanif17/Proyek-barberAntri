import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

import { getSupabaseEnv } from "./env";

/**
 * Klien Supabase untuk server (Server Component, Server Action, Route Handler).
 * Membaca sesi login dari cookie. Buat baru di setiap request, jangan disimpan global.
 */
export async function createClient() {
  // Supabase memakai Date.now() untuk mengecek masa berlaku sesi. Di Next 16
  // (Cache Components), nilai waktu seperti itu hanya boleh dipakai saat ada
  // permintaan sungguhan, jadi tunggu permintaan dulu dengan connection().
  await connection();

  const { url, key } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Component tidak boleh menulis cookie. Aman diabaikan karena
          // sesi diperbarui oleh proxy.ts.
        }
      },
    },
  });
}
