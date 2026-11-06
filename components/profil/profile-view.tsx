"use client";

import { useActionState, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { ChevronRight, LogOut } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/form/form-field";
import { FormMessage } from "@/components/form/form-message";
import { SectionCard } from "@/components/common/section-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { signOut } from "@/lib/actions/auth";
import type { FormState } from "@/lib/validation";
import type { FavoriteShop, MyProfile, NotifyPrefs } from "@/lib/data/me";
import { setNotifyPreference, updateMyProfile, type NotifyKey } from "@/lib/actions/antrean";

function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
}

/** "081234567788" -> "0812 xxxx 7788" */
function maskPhone(phone: string | null) {
  if (!phone) return "Nomor HP belum diisi";
  return phone.length >= 8 ? `${phone.slice(0, 4)} xxxx ${phone.slice(-4)}` : phone;
}

const NOTIFY_OPTIONS: { key: NotifyKey; prefKey: keyof NotifyPrefs; label: string; hint: string }[] = [
  { key: "notify_near", prefKey: "notifyNear", label: "Tinggal 2 antrean lagi", hint: "Biar kamu sempat berangkat." },
  { key: "notify_called", prefKey: "notifyCalled", label: "Saat dipanggil", hint: "Pemberitahuan saat giliranmu tiba." },
  { key: "notify_promo", prefKey: "notifyPromo", label: "Promo dari favorit", hint: "Info promo barbershop favoritmu." },
];

export function ProfileView({ profile, favorites }: { profile: MyProfile; favorites: FavoriteShop[] }) {
  const [editing, setEditing] = useState(false);
  const [prefs, setOptimisticPrefs] = useOptimistic(
    profile.prefs,
    (current, change: { prefKey: keyof NotifyPrefs; value: boolean }) => ({ ...current, [change.prefKey]: change.value }),
  );
  const [, startTransition] = useTransition();

  function togglePref(option: (typeof NOTIFY_OPTIONS)[number], value: boolean) {
    startTransition(async () => {
      setOptimisticPrefs({ prefKey: option.prefKey, value });
      const result = await setNotifyPreference(option.key, value);
      if (!result.ok) toast.error(result.message);
      else toast.success(value ? `Notifikasi "${option.label}" aktif` : `Notifikasi "${option.label}" mati`);
    });
  }

  const since = new Date(profile.memberSince).getFullYear();

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card-lg border border-border bg-surface p-4 tablet:p-5">
        <div className="flex items-center gap-4">
          <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-ink font-heading text-xl font-bold text-highlight">
            {initials(profile.name)}
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-heading text-xl font-bold">{profile.name}</span>
            <span className="text-[13px] text-muted-foreground">
              {maskPhone(profile.phone)} · pelanggan sejak {since}
            </span>
            {profile.email && <span className="truncate text-[13px] text-muted-foreground">{profile.email}</span>}
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
          Ubah profil
        </Button>
      </section>

      <SectionCard title="Notifikasi" description="Muncul di aplikasi saat halaman Antrean saya terbuka.">
        <ul className="flex flex-col">
          {NOTIFY_OPTIONS.map((option) => {
            const id = `notif-${option.key}`;
            return (
              <li
                key={option.key}
                className="flex items-center justify-between gap-4 border-t border-border py-3 first:border-t-0 first:pt-0"
              >
                <div className="flex flex-col gap-0.5">
                  <Label htmlFor={id}>{option.label}</Label>
                  <span className="text-[13px] text-muted-foreground">{option.hint}</span>
                </div>
                <Switch id={id} checked={prefs[option.prefKey]} onCheckedChange={(v) => togglePref(option, v)} />
              </li>
            );
          })}
        </ul>
      </SectionCard>

      <SectionCard title="Barbershop favorit">
        {favorites.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Belum ada. Tekan &quot;Simpan favorit&quot; di halaman barbershop.
          </p>
        ) : (
          <ul className="flex flex-col">
            {favorites.map((shop) => (
              <li key={shop.id} className="border-t border-border first:border-t-0">
                <Link
                  href={`/barbershop/${shop.id}`}
                  className="flex items-center justify-between gap-3 py-3 hover:text-primary"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold">{shop.name}</span>
                    <span className="truncate text-[13px] text-muted-foreground">{shop.address}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <form action={signOut}>
        <Button
          type="submit"
          variant="outline"
          size="lg"
          className="w-full border-danger/40 text-danger-text hover:bg-danger-soft hover:text-danger-text"
        >
          <LogOut aria-hidden="true" />
          Keluar dari akun
        </Button>
      </form>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>{editing && <EditProfileForm profile={profile} onDone={() => setEditing(false)} />}</DialogContent>
      </Dialog>
    </div>
  );
}

function EditProfileForm({ profile, onDone }: { profile: MyProfile; onDone: () => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await updateMyProfile(prev, formData);
    if (result.success) {
      toast.success("Profil disimpan");
      onDone();
    }
    return result;
  }, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Ubah profil</DialogTitle>
        <DialogDescription>Nama ini yang dipanggil kapster saat giliranmu tiba.</DialogDescription>
      </DialogHeader>
      {state.message && <FormMessage tone="error">{state.message}</FormMessage>}
      <FormField
        id="profile-name"
        name="name"
        label="Nama panggilan"
        maxLength={60}
        defaultValue={state.values?.name ?? profile.name}
        error={state.errors?.name}
      />
      <FormField
        id="profile-phone"
        name="phone"
        type="tel"
        inputMode="tel"
        label="Nomor HP"
        placeholder="08xx xxxx xxxx"
        defaultValue={state.values?.phone ?? profile.phone ?? ""}
        error={state.errors?.phone}
      />
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Batal
          </Button>
        </DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan"}
        </Button>
      </DialogFooter>
    </form>
  );
}
