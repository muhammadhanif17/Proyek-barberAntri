import { Suspense } from "react";
import type { Metadata } from "next";

import { AuthHeading } from "@/components/auth/auth-heading";
import { LoginForm } from "@/components/auth/login-form";
import { LoginFormFromUrl } from "@/components/auth/login-form-from-url";

export const metadata: Metadata = { title: "Masuk" };

export default function MasukPage() {
  return (
    <>
      <AuthHeading title="Masuk ke akunmu" description="Pilih kamu masuk sebagai apa." />
      {/* Form langsung tampil; isi dari URL (?next=, ?error=) menyusul di browser. */}
      <Suspense fallback={<LoginForm />}>
        <LoginFormFromUrl />
      </Suspense>
    </>
  );
}
