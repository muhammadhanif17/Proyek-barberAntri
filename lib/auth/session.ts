import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { Role } from "./routes";

export type CurrentUser = {
  id: string;
  email: string | null;
  role: Role;
  name: string;
  phone: string | null;
};

/**
 * Pengguna yang sedang masuk (atau null kalau tamu), lengkap dengan profilnya.
 * Membaca cookie, jadi komponen yang memanggilnya harus di dalam <Suspense>.
 * `cache` membuat fungsi ini hanya jalan sekali per permintaan halaman.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, name, phone")
    .eq("id", claims.sub)
    .maybeSingle();

  return {
    id: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role: profile?.role === "owner" ? "owner" : "customer",
    name: profile?.name || (typeof claims.email === "string" ? claims.email.split("@")[0] : "Kamu"),
    phone: profile?.phone ?? null,
  };
});

/** Inisial untuk avatar, mis. "Raka Pratama" -> "RP", "Raka" -> "RA". */
export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}
