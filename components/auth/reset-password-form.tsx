"use client";

import { useActionState } from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { updatePassword } from "@/lib/actions/auth";
import { MIN_PASSWORD_LENGTH, type FormState } from "@/lib/validation";
import { FormField } from "@/components/form/form-field";
import { FormMessage } from "@/components/form/form-message";

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(updatePassword, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {state.message && (
        <FormMessage tone="error">
          {state.message}{" "}
          <Link href="/lupa-sandi" className="font-semibold underline">
            Minta tautan baru
          </Link>
        </FormMessage>
      )}
      <FormField
        id="password"
        name="password"
        type="password"
        label="Kata sandi baru"
        placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
        autoComplete="new-password"
        error={state.errors?.password}
      />
      <FormField
        id="confirm"
        name="confirm"
        type="password"
        label="Ulangi kata sandi baru"
        placeholder="Ketik sekali lagi"
        autoComplete="new-password"
        error={state.errors?.confirm}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Sedang menyimpan…" : "Simpan kata sandi"}
      </Button>
    </form>
  );
}
