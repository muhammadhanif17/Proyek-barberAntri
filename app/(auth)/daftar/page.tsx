import type { Metadata } from "next";

import { AuthHeading } from "@/components/auth/auth-heading";
import { BackLink } from "@/components/auth/back-link";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Daftar" };

export default function DaftarPage() {
  return (
    <>
      <BackLink href="/masuk">Kembali ke masuk</BackLink>
      <AuthHeading title="Daftar sebagai pelanggan" description="Gratis selamanya. Cukup 1 menit." />
      <SignupForm />
    </>
  );
}
