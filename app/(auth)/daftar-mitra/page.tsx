import type { Metadata } from "next";

import { MitraSignupForm } from "@/components/auth/mitra-signup-form";

export const metadata: Metadata = { title: "Daftar mitra" };

// Daftar mitra 3 langkah: akun pemilik -> profil barbershop -> pilih paket.
export default function DaftarMitraPage() {
  return <MitraSignupForm />;
}
