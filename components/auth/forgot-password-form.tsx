"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { sendPasswordResetLink } from "@/lib/actions/auth";
import type { FormState } from "@/lib/validation";
import { FormField } from "@/components/form/form-field";
import { FormMessage } from "@/components/form/form-message";

export function ForgotPasswordForm({ notice }: { notice?: React.ReactNode }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(sendPasswordResetLink, {});

  if (state.success) {
    return (
      <FormMessage tone="success" title="Tautan terkirim">
        Kalau {state.values?.email} terdaftar, tautan untuk membuat kata sandi baru sudah dikirim.
        Cek kotak masuk (dan folder spam). Tautan berlaku 1 jam dan harus dibuka di browser ini juga.
      </FormMessage>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {notice}
      {state.message && <FormMessage tone="error">{state.message}</FormMessage>}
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
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sedang mengirim…" : "Kirim tautan"}
      </Button>
    </form>
  );
}
