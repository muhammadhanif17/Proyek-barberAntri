"use client";

import { useSearchParams } from "next/navigation";

import { FormMessage } from "@/components/form/form-message";
import { LoginForm } from "./login-form";

/**
 * Form masuk yang membaca URL:
 * - ?next=/antrean   -> setelah masuk kembali ke halaman itu, dan beri tahu alasannya
 * - ?error=tautan    -> tautan konfirmasi dari email sudah tidak berlaku
 */
export function LoginFormFromUrl() {
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? undefined;
  const linkError = searchParams.get("error") === "tautan";
  const forMitra = next?.startsWith("/mitra") ?? false;

  const notice = linkError ? (
    <FormMessage tone="warning" title="Tautannya tidak berlaku">
      Tautan konfirmasi sudah kedaluwarsa atau sudah dipakai. Silakan masuk dengan email dan kata
      sandimu.
    </FormMessage>
  ) : next ? (
    <FormMessage tone="info">
      {forMitra
        ? "Masuk sebagai mitra untuk membuka dashboard barbershop-mu."
        : "Masuk dulu untuk melanjutkan. Setelah masuk, kamu langsung dibawa ke halaman tadi."}
    </FormMessage>
  ) : null;

  return <LoginForm notice={notice} next={next} initialRole={forMitra ? "owner" : "customer"} />;
}
