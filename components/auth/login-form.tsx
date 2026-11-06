"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/actions/auth";
import type { Role } from "@/lib/auth/routes";
import type { FormState } from "@/lib/validation";
import { FormField } from "@/components/form/form-field";
import { FormMessage } from "@/components/form/form-message";

const roleOptions: { value: Role; label: string }[] = [
  { value: "customer", label: "Pelanggan" },
  { value: "owner", label: "Mitra Barbershop" },
];

type LoginFormProps = {
  notice?: React.ReactNode;
  /** Halaman tujuan setelah masuk (dari ?next= di URL). */
  next?: string;
  initialRole?: Role;
};

export function LoginForm({ notice, next, initialRole = "customer" }: LoginFormProps) {
  const [role, setRole] = useState<Role>(initialRole);
  const [state, formAction, pending] = useActionState<FormState, FormData>(signIn, {});
  const isCustomer = role === "customer";

  return (
    <div className="flex flex-col gap-5">
      {/* Pilihan peran: akun hanya bisa masuk lewat tab yang sesuai perannya. */}
      <div
        role="radiogroup"
        aria-label="Masuk sebagai"
        className="grid grid-cols-2 gap-1.5 rounded-button bg-border p-1.5"
      >
        {roleOptions.map((option) => {
          const selected = role === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setRole(option.value)}
              className={cn(
                "h-11 rounded-input text-sm font-semibold transition-colors",
                selected ? "bg-surface text-ink shadow-sm" : "text-muted-foreground hover:text-ink",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {notice}
      {state.message && <FormMessage tone="error">{state.message}</FormMessage>}

      <form action={formAction} noValidate className="flex flex-col gap-5">
        {next && <input type="hidden" name="next" value={next} />}
        <input type="hidden" name="role" value={role} />
        <div className="flex flex-col gap-3.5">
          <FormField
            id="email"
            name="email"
            type="email"
            label="Email"
            placeholder="nama@email.com"
            autoComplete="email"
            defaultValue={state.values?.email}
            error={state.errors?.email}
          />
          <FormField
            id="password"
            name="password"
            type="password"
            label="Kata sandi"
            placeholder="Kata sandi akunmu"
            autoComplete="current-password"
            error={state.errors?.password}
            labelAction={
              <Link href="/lupa-sandi" className="text-[13px] font-semibold text-primary hover:underline">
                Lupa kata sandi?
              </Link>
            }
          />
        </div>

        <Button type="submit" size="lg" variant={isCustomer ? "default" : "ink"} disabled={pending}>
          {pending ? "Sedang masuk…" : isCustomer ? "Masuk sebagai Pelanggan" : "Masuk ke Dashboard Mitra"}
        </Button>
      </form>

      <div className="flex items-center gap-3 text-[13px] text-muted-foreground" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        atau
        <span className="h-px flex-1 bg-border" />
      </div>

      <div className="flex flex-col gap-3">
        {isCustomer && (
          <div className="flex flex-col gap-1.5">
            <Button asChild size="lg" variant="outline">
              <Link href="/peta">Lanjut sebagai tamu</Link>
            </Button>
            <p className="text-center text-[13px] text-muted-foreground">
              Bisa lihat peta dan antrean. Untuk ambil antrean, kamu perlu masuk dulu.
            </p>
          </div>
        )}
        <Button type="button" size="lg" variant="outline" disabled>
          Lanjutkan dengan Google
          <span className="rounded-full bg-warning-soft px-2 py-0.5 text-xs font-bold text-warning-text">
            Segera hadir
          </span>
        </Button>
      </div>

      <div className="flex flex-col items-center gap-1 text-sm text-muted-foreground">
        <p>
          Belum punya akun?{" "}
          <Link href="/daftar" className="inline-block py-1 font-semibold text-primary hover:underline">
            Daftar pelanggan
          </Link>
        </p>
        <p>
          Punya barbershop?{" "}
          <Link href="/daftar-mitra" className="inline-block py-1 font-semibold text-primary hover:underline">
            Daftar jadi mitra
          </Link>
        </p>
      </div>
    </div>
  );
}
