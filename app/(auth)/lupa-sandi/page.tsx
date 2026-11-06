import { Suspense } from "react";
import type { Metadata } from "next";

import { AuthHeading } from "@/components/auth/auth-heading";
import { BackLink } from "@/components/auth/back-link";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { LinkErrorNotice } from "@/components/auth/link-error-notice";

export const metadata: Metadata = { title: "Lupa kata sandi" };

export default function LupaSandiPage() {
  return (
    <>
      <BackLink href="/masuk">Kembali ke masuk</BackLink>
      <AuthHeading
        title="Atur ulang kata sandi"
        description="Masukkan email akunmu. Kami kirim tautan untuk membuat kata sandi baru."
      />
      <ForgotPasswordForm
        notice={
          <Suspense fallback={null}>
            <LinkErrorNotice>
              Tautannya sudah kedaluwarsa, sudah pernah dipakai, atau dibuka di browser lain. Minta tautan baru di bawah, lalu buka tautannya di browser ini.
            </LinkErrorNotice>
          </Suspense>
        }
      />
    </>
  );
}
