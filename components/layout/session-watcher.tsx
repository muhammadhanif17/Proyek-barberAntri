"use client";

import { useEffect } from "react";

import { createClient } from "@/lib/supabase/client";

/**
 * Satu browser hanya bisa memegang satu sesi login (disimpan di cookie yang
 * dipakai bersama semua tab). Kalau di tab lain kamu masuk/keluar dengan akun
 * berbeda, tab ini dimuat ulang saat dibuka lagi supaya tampilannya sesuai
 * akun yang sedang aktif.
 */
export function SessionWatcher({ userId }: { userId: string | null }) {
  useEffect(() => {
    const supabase = createClient();
    let checking = false;

    const check = async () => {
      if (checking || document.visibilityState !== "visible") return;
      checking = true;
      try {
        const { data } = await supabase.auth.getSession();
        const current = data.session?.user.id ?? null;
        if (current !== userId) window.location.reload();
      } finally {
        checking = false;
      }
    };

    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [userId]);

  return null;
}
