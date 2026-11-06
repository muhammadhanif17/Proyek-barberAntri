"use client";

import { useActionState, useOptimistic, useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";

import { FormField } from "@/components/form/form-field";
import { FormMessage } from "@/components/form/form-message";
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
import { Textarea } from "@/components/ui/textarea";
import type { FormState } from "@/lib/validation";
import type { ShopService } from "@/lib/data/mitra";
import { formatRupiah } from "@/lib/format";
import { addService, setServiceVisible, updateServicePrice } from "@/lib/actions/toko";
import { SectionCard } from "@/components/common/section-card";

export function ServicesSection({ services }: { services: ShopService[] }) {
  // Tampilan langsung berubah saat toggle diklik, sambil menunggu server.
  const [optimisticServices, setOptimisticVisible] = useOptimistic(
    services,
    (list, change: { id: string; isVisible: boolean }) =>
      list.map((s) => (s.id === change.id ? { ...s, isVisible: change.isVisible } : s)),
  );
  const [, startTransition] = useTransition();
  const [priceTarget, setPriceTarget] = useState<ShopService | null>(null);
  const [adding, setAdding] = useState(false);

  function toggleVisible(service: ShopService, isVisible: boolean) {
    startTransition(async () => {
      setOptimisticVisible({ id: service.id, isVisible });
      const result = await setServiceVisible(service.id, isVisible);
      if (!result.ok) toast.error(result.message);
      else toast.success(isVisible ? `${service.name} ditampilkan ke pelanggan` : `${service.name} disembunyikan`);
    });
  }

  return (
    <SectionCard
      title="Daftar layanan"
      description="Layanan yang disembunyikan tidak bisa dipilih pelanggan."
      action={
        <Button variant="ink" size="sm" onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" />
          Tambah layanan
        </Button>
      }
    >
      {optimisticServices.length === 0 ? (
        <p className="rounded-card bg-bg p-4 text-sm text-muted-foreground">
          Belum ada layanan. Tambahkan layanan pertama supaya pelanggan bisa ambil antrean.
        </p>
      ) : (
        <ul className="flex flex-col">
          {optimisticServices.map((service) => {
            const switchId = `layanan-${service.id}`;
            return (
              <li
                key={service.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border py-3 first:border-t-0 first:pt-0"
              >
                <div className="flex min-w-40 flex-1 flex-col gap-0.5">
                  <span className={cn("font-semibold", !service.isVisible && "text-muted-foreground")}>
                    {service.name}
                  </span>
                  <span className="text-[13px] text-muted-foreground">
                    {service.durationMin} menit · {formatRupiah(service.price)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id={switchId}
                    checked={service.isVisible}
                    onCheckedChange={(checked) => toggleVisible(service, checked)}
                  />
                  <Label htmlFor={switchId} className="w-28 text-[13px]">
                    {service.isVisible ? "Tampil" : "Disembunyikan"}
                  </Label>
                </div>
                <Button variant="outline" size="sm" onClick={() => setPriceTarget(service)}>
                  Ubah harga
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <PriceDialog service={priceTarget} onClose={() => setPriceTarget(null)} />
      <AddServiceDialog open={adding} onOpenChange={setAdding} />
    </SectionCard>
  );
}

function PriceDialog({ service, onClose }: { service: ShopService | null; onClose: () => void }) {
  // Simpan layanan terakhir supaya isi dialog tidak hilang saat animasi menutup.
  const [shown, setShown] = useState(service);
  if (service && service !== shown) setShown(service);

  return (
    <Dialog open={service !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>{shown && <PriceForm key={shown.id} service={shown} onDone={onClose} />}</DialogContent>
    </Dialog>
  );
}

function PriceForm({ service, onDone }: { service: ShopService; onDone: () => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await updateServicePrice(prev, formData);
    if (result.success) {
      toast.success(`Harga ${service.name} disimpan`);
      onDone();
    }
    return result;
  }, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Ubah harga layanan</DialogTitle>
        <DialogDescription>
          {service.name} · {service.durationMin} menit
        </DialogDescription>
      </DialogHeader>
      {state.message && <FormMessage tone="error">{state.message}</FormMessage>}
      <input type="hidden" name="serviceId" value={service.id} />
      <FormField
        id="price"
        name="price"
        label="Harga baru (Rp)"
        inputMode="numeric"
        autoComplete="off"
        defaultValue={state.values?.price ?? String(service.price)}
        error={state.errors?.price}
        hint={`Harga sekarang ${formatRupiah(service.price)}. Dibayar pelanggan di tempat.`}
      />
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Batal
          </Button>
        </DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan harga"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function AddServiceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>{open && <AddServiceForm onDone={() => onOpenChange(false)} />}</DialogContent>
    </Dialog>
  );
}

function AddServiceForm({ onDone }: { onDone: () => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await addService(prev, formData);
    if (result.success) {
      toast.success("Layanan baru ditambahkan");
      onDone();
    }
    return result;
  }, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Tambah layanan</DialogTitle>
        <DialogDescription>Durasi dipakai untuk menghitung estimasi waktu tunggu.</DialogDescription>
      </DialogHeader>
      {state.message && <FormMessage tone="error">{state.message}</FormMessage>}
      <FormField
        id="name"
        name="name"
        label="Nama layanan"
        placeholder="Contoh: Potong rambut"
        maxLength={60}
        defaultValue={state.values?.name}
        error={state.errors?.name}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">Deskripsi (opsional)</Label>
        <Textarea
          id="description"
          name="description"
          placeholder="Contoh: Potong, cuci, dan styling sederhana."
          maxLength={200}
          defaultValue={state.values?.description}
          aria-invalid={state.errors?.description ? true : undefined}
        />
        {state.errors?.description && (
          <p className="text-[13px] font-semibold text-destructive">{state.errors.description}</p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField
          id="duration"
          name="duration"
          label="Durasi (menit)"
          inputMode="numeric"
          placeholder="30"
          defaultValue={state.values?.duration}
          error={state.errors?.duration}
        />
        <FormField
          id="price-new"
          name="price"
          label="Harga (Rp)"
          inputMode="numeric"
          placeholder="35000"
          defaultValue={state.values?.price}
          error={state.errors?.price}
        />
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Batal
          </Button>
        </DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? "Menambahkan…" : "Tambah"}
        </Button>
      </DialogFooter>
    </form>
  );
}
