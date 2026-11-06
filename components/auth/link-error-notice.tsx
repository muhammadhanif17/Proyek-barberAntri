"use client";

import { useSearchParams } from "next/navigation";

import { FormMessage } from "@/components/form/form-message";

/** Pesan kalau pengguna datang dari tautan email yang sudah kedaluwarsa (?error=tautan). */
export function LinkErrorNotice({ children }: { children: React.ReactNode }) {
  const searchParams = useSearchParams();
  if (searchParams.get("error") !== "tautan") return null;

  return (
    <FormMessage tone="warning" title="Tautannya tidak berlaku">
      {children}
    </FormMessage>
  );
}
