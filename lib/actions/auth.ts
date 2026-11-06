"use server";

// Server action = fungsi yang jalan di server dan dipanggil langsung dari form.
// Kata sandi diproses di server, tidak pernah disimpan di browser.

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { PLAN_IDS, type PlanId } from "@/lib/plans";
import { createClient } from "@/lib/supabase/server";
import { homePathFor, pathAfterLogin, type Role } from "@/lib/auth/routes";
import {
  authErrorMessage,
  field,
  hasErrors,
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

/** Alamat aplikasi saat ini (mis. http://localhost:3000), untuk tautan di email. */
async function getOrigin() {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocol = h.get("x-forwarded-proto") ?? "http";
  return `${protocol}://${host}`;
}

/** Peran akun yang sedang masuk menurut tabel profiles (sumber yang dipercaya). */
async function currentRole(supabase: Awaited<ReturnType<typeof createClient>>): Promise<Role | null> {
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  return profile?.role === "owner" ? "owner" : "customer";
}

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");
  const next = field(formData, "next");
  const chosenRole: Role = field(formData, "role") === "owner" ? "owner" : "customer";
  const values = { email };

  const errors = {
    email: validateEmail(email),
    password: password ? undefined : "Kata sandi belum diisi.",
  };
  if (hasErrors(errors)) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { message: authErrorMessage(error), values };

  const role = (await currentRole(supabase)) ?? "customer";

  // Akun hanya boleh masuk lewat tab yang sesuai perannya.
  if (role !== chosenRole) {
    await supabase.auth.signOut();
    return {
      message:
        role === "owner"
          ? 'Akun ini terdaftar sebagai mitra barbershop. Pilih "Mitra Barbershop" di atas untuk masuk ke dashboard.'
          : 'Akun ini terdaftar sebagai pelanggan. Pilih "Pelanggan" di atas untuk masuk, atau daftar jadi mitra dengan email lain.',
      values,
    };
  }

  redirect(pathAfterLogin(next, role));
}

export async function signUpCustomer(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = field(formData, "name");
  const email = field(formData, "email");
  const phone = normalizePhone(field(formData, "phone"));
  const password = String(formData.get("password") ?? "");
  const values = { name, email, phone };

  const errors = {
    name: !name ? "Nama panggilan belum diisi." : name.length > 60 ? "Nama terlalu panjang." : undefined,
    email: validateEmail(email),
    phone: validatePhone(phone),
    password: validateNewPassword(password),
  };
  if (hasErrors(errors)) return { errors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Dibaca trigger handle_new_user untuk membuat baris profiles.
      data: { name, phone, role: "customer" },
      emailRedirectTo: `${await getOrigin()}/auth/callback?next=/peta`,
    },
  });
  if (error) return { message: authErrorMessage(error), values };

  // Kalau "Confirm email" di Supabase menyala, akun belum langsung masuk.
  if (!data.session) {
    return {
      success: true,
      message: "Akunmu sudah dibuat. Cek email untuk konfirmasi, lalu masuk.",
      values,
    };
  }

  redirect("/peta");
}

/** Daftar mitra 3 langkah: akun pemilik + profil barbershop + paket, dikirim sekaligus. */
export async function signUpOwner(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = field(formData, "name");
  const email = field(formData, "email");
  const password = String(formData.get("password") ?? "");
  const shopName = field(formData, "shopName");
  const whatsapp = normalizePhone(field(formData, "whatsapp"));
  const address = field(formData, "address");
  const lat = Number(field(formData, "lat") || Number.NaN);
  const lng = Number(field(formData, "lng") || Number.NaN);
  const planInput = field(formData, "plan");
  const values = { name, email, shopName, whatsapp, address };

  const errors = {
    name: validateName(name, "Nama pemilik"),
    email: validateEmail(email),
    password: validateNewPassword(password),
    shopName: validateShopName(shopName),
    whatsapp: validatePhone(whatsapp, "Nomor WhatsApp"),
    address: validateAddress(address),
    location: validateLocation(lat, lng),
    plan: PLAN_IDS.includes(planInput as PlanId) ? undefined : "Pilih salah satu paket.",
  };
  if (hasErrors(errors)) return { errors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      // Trigger handle_new_user membuat profil + barbershop dari data ini.
      data: {
        name,
        role: "owner",
        shop: { name: shopName, whatsapp, address, lat, lng, plan: planInput },
      },
      emailRedirectTo: `${await getOrigin()}/auth/callback?next=/mitra/antrean`,
    },
  });

  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { errors: { email: authErrorMessage(error) }, values };
    }
    if (error.code === "unexpected_failure") {
      return {
        message: "Data barbershop belum bisa disimpan. Cek lagi isian di langkah 2, lalu coba sekali lagi.",
        values,
      };
    }
    return { message: authErrorMessage(error), values };
  }

  if (!data.session) {
    return {
      success: true,
      message: "Akun mitra sudah dibuat. Cek email untuk konfirmasi, lalu masuk ke dashboard.",
      values,
    };
  }

  redirect("/mitra/antrean");
}

export async function sendPasswordResetLink(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = field(formData, "email");
  const values = { email };

  const errors = { email: validateEmail(email) };
  if (hasErrors(errors)) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await getOrigin()}/auth/callback?next=/atur-sandi`,
  });

  // Supaya orang lain tidak bisa menebak email mana yang terdaftar, pesannya
  // tetap "terkirim" kecuali kena batas pengiriman.
  if (error && error.code?.startsWith("over_")) {
    return { message: authErrorMessage(error), values };
  }
  return { success: true, values };
}

export async function updatePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  const errors = {
    password: validateNewPassword(password),
    confirm: !confirm
      ? "Ulangi kata sandi barumu."
      : confirm !== password
        ? "Kata sandi tidak sama."
        : undefined,
  };
  if (hasErrors(errors)) return { errors };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims) {
    return {
      message: "Sesi untuk mengganti kata sandi sudah berakhir. Minta tautan baru ya.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { message: authErrorMessage(error) };

  redirect(homePathFor((await currentRole(supabase)) ?? "customer"));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/masuk");
}
