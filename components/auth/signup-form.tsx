"use client";

import { useActionState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { signUpCustomer } from "@/lib/actions/auth";
import { MIN_PASSWORD_LENGTH, type FormState } from "@/lib/validation";
import { FormField } from "@/components/form/form-field";
import { FormMessage } from "@/components/form/form-message";

export function SignupForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(signUpCustomer, {});

  if (state.success) {
    return (
      <div className="flex flex-col gap-4">
        <FormMessage tone="success" title="Tinggal satu langkah lagi">
          {state.message}
        </FormMessage>
        <Button asChild size="lg">
          <Link href="/masuk">Ke halaman masuk</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-5">
      {state.message && <FormMessage tone="error">{state.message}</FormMessage>}

      <div className="flex flex-col gap-3.5">
        <FormField
          id="name"
          name="name"
          label="Nama panggilan"
          placeholder="Nama yang dipanggil kapster"
          autoComplete="nickname"
          maxLength={60}
          defaultValue={state.values?.name}
          error={state.errors?.name}
        />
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
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          label="Nomor HP"
          placeholder="08xx xxxx xxxx"
          autoComplete="tel"
          defaultValue={state.values?.phone}
          error={state.errors?.phone}
        />
        <FormField
          id="password"
          name="password"
          type="password"
          label="Kata sandi"
          placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
          autoComplete="new-password"
          error={state.errors?.password}
        />
      </div>

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sedang membuat akun…" : "Buat akun & mulai cari"}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="inline-block py-1 font-semibold text-primary hover:underline">
          Masuk
        </Link>
      </p>
    </form>
  );
}
