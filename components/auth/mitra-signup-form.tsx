"use client";

import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "cn";

import { LocationPicker } from "@/components/map/location-picker";
import { Button } from "@/components/ui/button";
import { signUpOwner } from "@/lib/actions/auth";
import {
  MIN_PASSWORD_LENGTH,
  normalizePhone,
  validateAddress,
  validateEmail,
  validateLocation,
  validateName,
  validateNewPassword,
  validatePhone,
  validateShopName,
  type FormState,
} from "@/lib/validation";
import type { LatLng } from "@/lib/geo";
import { PLANS, planPriceText, type PlanId } from "@/lib/plans";
import { FormField } from "@/components/form/form-field";
import { FormMessage } from "@/components/form/form-message";

const STEP_TITLES = ["Akun pemilik", "Profil barbershop", "Pilih paket langganan"];

// Kolom mana ada di langkah berapa (untuk kembali ke langkah yang error).
const FIELD_STEP: Record<string, number> = {
  name: 1,
  email: 1,
  password: 1,
  shopName: 2,
  whatsapp: 2,
  address: 2,
  location: 2,
  plan: 3,
};

type Errors = Partial<Record<string, string>>;

export function MitraSignupForm() {
  const [state, formAction, pending] = useActionState<FormState, FormData>(signUpOwner, {});
  const formRef = useRef<HTMLFormElement>(null);
  const [step, setStep] = useState(1);
  const [location, setLocation] = useState<LatLng | null>(null);
  const [plan, setPlan] = useState<PlanId>("pro");
  const [clientErrors, setClientErrors] = useState<Errors>({});

  // Kalau server mengembalikan error, pindah ke langkah tempat error pertama.
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    const errorSteps = Object.keys(state.errors ?? {})
      .filter((key) => state.errors?.[key])
      .map((key) => FIELD_STEP[key] ?? 1);
    if (errorSteps.length > 0) setStep(Math.min(...errorSteps));
    setClientErrors({});
  }

  // Isi kosong ("") di clientErrors = error kolom itu sudah ditutup karena diketik ulang.
  const errorFor = (name: string) =>
    name in clientErrors ? clientErrors[name] || undefined : state.errors?.[name];

  function clearFieldError(event: React.FormEvent<HTMLFormElement>) {
    const { name } = event.target as HTMLInputElement;
    if (name && errorFor(name)) setClientErrors((errors) => ({ ...errors, [name]: "" }));
  }

  function validateStep(current: number): Errors {
    const data = new FormData(formRef.current ?? undefined);
    const get = (name: string) => String(data.get(name) ?? "").trim();
    if (current === 1) {
      return {
        name: validateName(get("name"), "Nama pemilik"),
        email: validateEmail(get("email")),
        password: validateNewPassword(String(data.get("password") ?? "")),
      };
    }
    if (current === 2) {
      return {
        shopName: validateShopName(get("shopName")),
        whatsapp: validatePhone(normalizePhone(get("whatsapp")), "Nomor WhatsApp"),
        address: validateAddress(get("address")),
        location: validateLocation(location?.lat ?? Number.NaN, location?.lng ?? Number.NaN),
      };
    }
    return {};
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    if (step === 3) return; // kirim ke server
    event.preventDefault();
    const errors = validateStep(step);
    setClientErrors(errors);
    if (Object.values(errors).some(Boolean)) return;
    setStep(step + 1);
  }

  function goBack() {
    setClientErrors({});
    setStep(step - 1);
  }

  if (state.success) {
    return (
      <div className="flex flex-col gap-4">
        <FormMessage tone="success" title="Pendaftaran berhasil">
          {state.message}
        </FormMessage>
        <Button asChild size="lg">
          <Link href="/masuk?next=%2Fmitra%2Fantrean">Ke halaman masuk</Link>
        </Button>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      onInput={clearFieldError}
      noValidate
      className="flex flex-col gap-5"
    >
      {step === 1 ? (
        <Link
          href="/masuk"
          className="flex h-11 items-center gap-2 self-start text-sm font-semibold text-ink hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Kembali ke masuk
        </Link>
      ) : (
        <button
          type="button"
          onClick={goBack}
          className="flex h-11 items-center gap-2 self-start text-sm font-semibold text-ink hover:text-primary"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Langkah sebelumnya
        </button>
      )}

      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-bold text-primary">Langkah {step} dari 3</span>
        <h1 className="text-[28px] leading-tight font-bold tracking-tight">{STEP_TITLES[step - 1]}</h1>
      </div>
      <div
        className="grid grid-cols-3 gap-1.5"
        role="progressbar"
        aria-label="Langkah pendaftaran"
        aria-valuemin={1}
        aria-valuemax={3}
        aria-valuenow={step}
      >
        {[1, 2, 3].map((n) => (
          <span key={n} className={cn("h-1.5 rounded-full", n <= step ? "bg-primary" : "bg-border")} />
        ))}
      </div>

      {state.message && <FormMessage tone="error">{state.message}</FormMessage>}

      {/* Semua langkah tetap ada di form (hanya disembunyikan) supaya isinya
          ikut terkirim saat langkah terakhir dikirim. */}
      <fieldset hidden={step !== 1} className="flex flex-col gap-3.5">
        <legend className="sr-only">Akun pemilik</legend>
        <FormField
          id="name"
          name="name"
          label="Nama pemilik"
          placeholder="Nama lengkap"
          autoComplete="name"
          maxLength={60}
          defaultValue={state.values?.name}
          error={errorFor("name")}
        />
        <FormField
          id="email"
          name="email"
          type="email"
          label="Email"
          placeholder="nama@email.com"
          autoComplete="email"
          defaultValue={state.values?.email}
          error={errorFor("email")}
        />
        <FormField
          id="password"
          name="password"
          type="password"
          label="Kata sandi"
          placeholder={`Minimal ${MIN_PASSWORD_LENGTH} karakter`}
          autoComplete="new-password"
          error={errorFor("password")}
        />
      </fieldset>

      <fieldset hidden={step !== 2} className="flex flex-col gap-3.5">
        <legend className="sr-only">Profil barbershop</legend>
        <FormField
          id="shopName"
          name="shopName"
          label="Nama barbershop"
          placeholder="Contoh: Kapster Corner"
          autoComplete="organization"
          maxLength={60}
          defaultValue={state.values?.shopName}
          error={errorFor("shopName")}
        />
        <FormField
          id="whatsapp"
          name="whatsapp"
          type="tel"
          inputMode="tel"
          label="Nomor WhatsApp"
          placeholder="08xx xxxx xxxx"
          autoComplete="tel"
          defaultValue={state.values?.whatsapp}
          error={errorFor("whatsapp")}
        />
        <FormField
          id="address"
          name="address"
          label="Alamat"
          placeholder="Jalan, nomor, kota"
          autoComplete="street-address"
          maxLength={200}
          defaultValue={state.values?.address}
          error={errorFor("address")}
        />
        <input type="hidden" name="lat" value={location?.lat ?? ""} />
        <input type="hidden" name="lng" value={location?.lng ?? ""} />
        {/* Peta baru dimuat saat langkah 2 dibuka. */}
        {step >= 2 && (
          <LocationPicker
            value={location}
            onChange={(value) => {
              setLocation(value);
              setClientErrors((errors) => ({ ...errors, location: "" }));
            }}
            error={errorFor("location")}
          />
        )}
      </fieldset>

      <fieldset hidden={step !== 3} className="flex flex-col gap-2.5">
        <legend className="sr-only">Pilih paket langganan</legend>
        {PLANS.map((option) => (
          <label
            key={option.id}
            className={cn(
              "flex cursor-pointer items-center justify-between gap-3 rounded-card border-2 bg-surface p-4 transition-colors",
              "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              plan === option.id ? "border-primary bg-primary-soft" : "border-border hover:border-input",
            )}
          >
            <input
              type="radio"
              name="plan"
              value={option.id}
              checked={plan === option.id}
              onChange={() => setPlan(option.id)}
              className="sr-only"
            />
            <span className="flex flex-col gap-0.5">
              <span className="text-base font-bold text-ink">{option.name}</span>
              <span className="text-[13px] text-muted-foreground">{option.summary}</span>
            </span>
            <span className="text-sm font-bold whitespace-nowrap text-ink">{planPriceText(option)}</span>
          </label>
        ))}
        {errorFor("plan") && (
          <p className="text-[13px] font-semibold text-destructive">{errorFor("plan")}</p>
        )}
        <p className="text-[13px] text-muted-foreground">
          Belum ada pembayaran sekarang. Paket bisa diganti kapan saja dari menu Paket.
        </p>
      </fieldset>

      <Button type="submit" size="lg" disabled={pending}>
        {step < 3 ? "Lanjut" : pending ? "Sedang mendaftarkan…" : "Selesai & buka dashboard"}
      </Button>

      {step === 1 && (
        <p className="text-center text-sm text-muted-foreground">
          Sudah punya akun mitra?{" "}
          <Link
            href="/masuk?next=%2Fmitra%2Fantrean"
            className="inline-block py-1 font-semibold text-primary hover:underline"
          >
            Masuk
          </Link>
        </p>
      )}
    </form>
  );
}
