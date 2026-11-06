"use client";

import { useActionState } from "react";
import { toast } from "sonner";

import { FormField } from "@/components/form/form-field";
import { FormMessage } from "@/components/form/form-message";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/validation";
import { saveQueueRules } from "@/lib/actions/toko";
import { SectionCard } from "@/components/common/section-card";

type QueueRules = {
  maxOnlineQueue: number;
  skipAfterMin: number;
  closeQueueBeforeMin: number;
};

export function QueueRulesForm({ rules }: { rules: QueueRules }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await saveQueueRules(prev, formData);
    if (result.success) toast.success("Aturan antrean disimpan");
    return result;
  }, {});

  const value = (name: keyof QueueRules) => state.values?.[name] ?? String(rules[name]);

  return (
    <SectionCard title="Aturan antrean">
      <form action={formAction} noValidate className="flex flex-col gap-4">
        {state.message && <FormMessage tone="error">{state.message}</FormMessage>}
        <div className="grid gap-3.5 tablet:grid-cols-2 desktop:grid-cols-3">
          <FormField
            id="maxOnlineQueue"
            name="maxOnlineQueue"
            label="Maks. antrean online"
            inputMode="numeric"
            defaultValue={value("maxOnlineQueue")}
            error={state.errors?.maxOnlineQueue}
            hint="Jumlah tiket dari aplikasi per hari."
          />
          <FormField
            id="skipAfterMin"
            name="skipAfterMin"
            label="Lewati jika telat (menit)"
            inputMode="numeric"
            defaultValue={value("skipAfterMin")}
            error={state.errors?.skipAfterMin}
            hint="Setelah dipanggil tapi belum datang."
          />
          <FormField
            id="closeQueueBeforeMin"
            name="closeQueueBeforeMin"
            label="Tutup antrean sebelum tutup (menit)"
            inputMode="numeric"
            defaultValue={value("closeQueueBeforeMin")}
            error={state.errors?.closeQueueBeforeMin}
            hint="Antrean online berhenti sebelum jam tutup."
          />
        </div>
        <Button type="submit" disabled={pending} className="self-end">
          {pending ? "Menyimpan…" : "Simpan aturan"}
        </Button>
      </form>
    </SectionCard>
  );
}
