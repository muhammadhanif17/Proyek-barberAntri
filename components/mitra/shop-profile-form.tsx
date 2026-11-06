"use client";

import { useActionState, useState } from "react";
import { toast } from "sonner";

import { FormField } from "@/components/form/form-field";
import { FormMessage } from "@/components/form/form-message";
import { LocationPicker } from "@/components/map/location-picker";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/validation";
import { toTimeInput } from "@/lib/format";
import type { LatLng } from "@/lib/geo";
import { saveShopProfile } from "@/lib/actions/toko";
import { SectionCard } from "@/components/common/section-card";

type ShopProfile = {
  name: string;
  whatsapp: string | null;
  openTime: string;
  closeTime: string;
  address: string;
  lat: number;
  lng: number;
};

export function ShopProfileForm({ shop }: { shop: ShopProfile }) {
  const [location, setLocation] = useState<LatLng | null>({ lat: shop.lat, lng: shop.lng });
  const [state, formAction, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await saveShopProfile(prev, formData);
    if (result.success) toast.success("Profil barbershop disimpan");
    return result;
  }, {});

  const value = (name: string, fallback: string) => state.values?.[name] ?? fallback;

  return (
    <SectionCard title="Profil barbershop" description="Tampil di halaman detail barbershop untuk pelanggan.">
      <form action={formAction} noValidate className="flex flex-col gap-4">
        {state.message && <FormMessage tone="error">{state.message}</FormMessage>}
        <div className="grid gap-3.5 tablet:grid-cols-2">
          <FormField
            id="name"
            name="name"
            label="Nama barbershop"
            maxLength={60}
            defaultValue={value("name", shop.name)}
            error={state.errors?.name}
          />
          <FormField
            id="whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            label="WhatsApp"
            placeholder="08xx xxxx xxxx"
            defaultValue={value("whatsapp", shop.whatsapp ?? "")}
            error={state.errors?.whatsapp}
          />
          <FormField
            id="openTime"
            name="openTime"
            type="time"
            label="Jam buka"
            defaultValue={value("openTime", toTimeInput(shop.openTime))}
            error={state.errors?.openTime}
          />
          <FormField
            id="closeTime"
            name="closeTime"
            type="time"
            label="Jam tutup"
            defaultValue={value("closeTime", toTimeInput(shop.closeTime))}
            error={state.errors?.closeTime}
          />
        </div>
        <FormField
          id="address"
          name="address"
          label="Alamat"
          placeholder="Jalan, nomor, kota"
          maxLength={200}
          defaultValue={value("address", shop.address)}
          error={state.errors?.address}
        />
        <input type="hidden" name="lat" value={location?.lat ?? ""} />
        <input type="hidden" name="lng" value={location?.lng ?? ""} />
        <LocationPicker id="lokasi-toko" value={location} onChange={setLocation} error={state.errors?.location} />
        <Button type="submit" disabled={pending} className="self-end">
          {pending ? "Menyimpan…" : "Simpan"}
        </Button>
      </form>
    </SectionCard>
  );
}
