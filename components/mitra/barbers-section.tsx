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
import type { FormState } from "@/lib/validation";
import type { ShopBarber } from "@/lib/data/mitra";
import { addBarber, setBarberOnDuty } from "@/lib/actions/toko";
import { SectionCard } from "@/components/common/section-card";

function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.slice(0, 2)).toUpperCase();
}

export function BarbersSection({ barbers }: { barbers: ShopBarber[] }) {
  const [optimisticBarbers, setOptimisticDuty] = useOptimistic(
    barbers,
    (list, change: { id: string; isOnDuty: boolean }) =>
      list.map((b) => (b.id === change.id ? { ...b, isOnDuty: change.isOnDuty } : b)),
  );
  const [, startTransition] = useTransition();
  const [adding, setAdding] = useState(false);

  function toggleDuty(barber: ShopBarber, isOnDuty: boolean) {
    startTransition(async () => {
      setOptimisticDuty({ id: barber.id, isOnDuty });
      const result = await setBarberOnDuty(barber.id, isOnDuty);
      if (!result.ok) toast.error(result.message);
      else toast.success(isOnDuty ? `${barber.name} masuk hari ini` : `${barber.name} libur hari ini`);
    });
  }

  return (
    <SectionCard
      title="Kapster"
      description="Kapster yang libur tidak bisa dipilih pelanggan hari ini."
      action={
        <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" />
          Tambah kapster
        </Button>
      }
    >
      {optimisticBarbers.length === 0 ? (
        <p className="rounded-card bg-bg p-4 text-sm text-muted-foreground">
          Belum ada kapster. Tambahkan kapster supaya pelanggan bisa memilih siapa yang memotong.
        </p>
      ) : (
        <ul className="grid gap-3 tablet:grid-cols-2 desktop:grid-cols-3">
          {optimisticBarbers.map((barber) => {
            const switchId = `kapster-${barber.id}`;
            return (
              <li key={barber.id} className="flex flex-col gap-3 rounded-card border border-border p-3.5">
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "flex size-11 shrink-0 items-center justify-center rounded-full bg-border text-sm font-bold",
                      !barber.isOnDuty && "text-muted-foreground",
                    )}
                    aria-hidden="true"
                  >
                    {initials(barber.name)}
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-semibold">{barber.name}</span>
                    <span className="truncate text-[13px] text-muted-foreground">
                      {barber.shiftText || "Jadwal belum diisi"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor={switchId} className="text-[13px]">
                    {barber.isOnDuty ? "Masuk hari ini" : "Libur hari ini"}
                  </Label>
                  <Switch
                    id={switchId}
                    checked={barber.isOnDuty}
                    onCheckedChange={(checked) => toggleDuty(barber, checked)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent>{adding && <AddBarberForm onDone={() => setAdding(false)} />}</DialogContent>
      </Dialog>
    </SectionCard>
  );
}

function AddBarberForm({ onDone }: { onDone: () => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await addBarber(prev, formData);
    if (result.success) {
      toast.success("Kapster baru ditambahkan");
      onDone();
    }
    return result;
  }, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Tambah kapster</DialogTitle>
        <DialogDescription>Kapster baru langsung berstatus masuk hari ini.</DialogDescription>
      </DialogHeader>
      {state.message && <FormMessage tone="error">{state.message}</FormMessage>}
      <FormField
        id="barber-name"
        name="name"
        label="Nama kapster"
        placeholder="Contoh: Rendi"
        maxLength={40}
        defaultValue={state.values?.name}
        error={state.errors?.name}
      />
      <FormField
        id="barber-shift"
        name="shift"
        label="Jadwal (opsional)"
        placeholder="Contoh: 09.00 – 17.00"
        maxLength={40}
        defaultValue={state.values?.shift}
        error={state.errors?.shift}
      />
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
