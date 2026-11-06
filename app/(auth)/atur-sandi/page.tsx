import type { Metadata } from "next";

import { AuthHeading } from "@/components/auth/auth-heading";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = { title: "Atur kata sandi baru" };

// Dibuka dari tautan di email "atur ulang kata sandi".
export default function AturSandiPage() {
  return (
    <>
      <AuthHeading
        title="Buat kata sandi baru"
        description="Pakai kata sandi yang mudah kamu ingat tapi sulit ditebak orang lain."
      />
      <ResetPasswordForm />
    </>
  );
}
