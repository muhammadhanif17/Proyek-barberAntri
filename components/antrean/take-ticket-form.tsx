"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { FormMessage } from "@/components/form/form-message";
import { RadioCard } from "@/components/form/radio-card";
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
import { Textarea } from "@/components/ui/textarea";
import type { ShopDetail } from "@/lib/data/shops";
import { formatRupiah } from "@/lib/format";
import { EMPTY_SUMMARY, type QueueSummary } from "@/lib/queue";
import { takeTicket } from "@/lib/actions/antrean";

type Props = {
  shop: ShopDetail;
  summary: QueueSummary | undefined;
  /** Tiket aktif pelanggan saat ini (untuk dialog "Ganti antrean?"). */
  activeTicket: { ticketNo: string; shopName: string } | null;
};

export function TakeTicketForm({ shop, summary = EMPTY_SUMMARY, activeTicket }: Props) {
  const router = useRouter();
  const [serviceId, setServiceId] = useState(shop.services[0]?.id ?? "");
  const [barberId, setBarberId] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [pending, startTransition] = useTransition();

  const service = shop.services.find((s) => s.id === serviceId);
  const barber = shop.barbers.find((b) => b.id === barberId);
  const onDutyBarbers = shop.barbers.filter((b) => b.isOnDuty);

  const closedReason = !shop.isOpen
    ? "Barbershop sedang tutup, jadi belum bisa antre."
    : !shop.acceptOnline
      ? "Antrean online sedang dijeda oleh barbershop. Coba lagi nanti."
      : shop.services.length === 0
        ? "Barbershop ini belum punya layanan yang bisa dipilih."
        : null;

  function submit(replace: boolean) {
    setError(null);
    startTransition(async () => {
      const result = await takeTicket({
        shopId: shop.id,
        serviceId,
        barberId: barberId || null,
        note,
        replace,
      });
      if (result.ok) {
        setConfirmReplace(false);
        toast.success(`Nomor ${result.data?.ticketNo} berhasil diambil`);
        router.push("/antrean");
        return;
      }
      if (result.code === "active_ticket_exists") {
        setConfirmReplace(true);
        return;
      }
      setConfirmReplace(false);
      setError(result.message);
    });
  }

  return (
    <div className="grid gap-5 desktop:grid-cols-[minmax(0,1fr)_360px] desktop:items-start">
      <div className="flex min-w-0 flex-col gap-5">
        <SectionCard title="1. Pilih layanan">
          <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Layanan">
            {shop.services.map((s) => (
              <RadioCard
                key={s.id}
                name="service"
                value={s.id}
                checked={serviceId === s.id}
                onChange={() => setServiceId(s.id)}
                title={s.name}
                description={`±${s.durationMin} menit${s.description ? ` · ${s.description}` : ""}`}
                aside={formatRupiah(s.price)}
              />
            ))}
          </div>
        </SectionCard>

        <SectionCard title="2. Pilih kapster" description="Pilih kapster tertentu hanya menghitung antrean kapster itu.">
          <div className="grid gap-2.5 tablet:grid-cols-2" role="radiogroup" aria-label="Kapster">
            <RadioCard
              name="barber"
              value=""
              checked={barberId === ""}
              onChange={() => setBarberId("")}
              title="Siapa saja"
              description="Paling cepat dilayani"
            />
            {onDutyBarbers.map((b) => (
              <RadioCard
                key={b.id}
                name="barber"
                value={b.id}
                checked={barberId === b.id}
                onChange={() => setBarberId(b.id)}
                title={b.name}
                description={b.shiftText || "Tersedia hari ini"}
              />
            ))}
          </div>
        </SectionCard>

        <SectionCard title="3. Catatan untuk kapster">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="note" className="sr-only">
              Catatan (opsional)
            </Label>
            <Textarea
              id="note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={200}
              placeholder="Opsional. Contoh: tipis di samping, jangan terlalu pendek."
            />
          </div>
        </SectionCard>
      </div>

      <aside className="flex flex-col gap-4 rounded-card-lg border border-border bg-surface p-5 desktop:sticky desktop:top-7">
        <h2 className="text-[19px] font-bold">Ringkasan</h2>
        <dl className="flex flex-col gap-2.5 text-sm">
          {[
            ["Barbershop", shop.name],
            ["Layanan", service ? `${service.name} · ±${service.durationMin} mnt` : "—"],
            ["Kapster", barber ? barber.name : "Siapa saja"],
            ["Posisi", `Ke-${summary.waitingCount + 1}`],
            ["Harga", service ? `${formatRupiah(service.price)} · bayar di tempat` : "—"],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-0.5 rounded-button bg-bg p-3.5">
          <span className="text-[13px] text-muted-foreground">Perkiraan giliranmu</span>
          <span className="font-heading text-2xl font-bold">±{summary.estWaitMin} menit</span>
        </div>

        {closedReason ? (
          <FormMessage tone="warning">{closedReason}</FormMessage>
        ) : (
          error && <FormMessage tone="error">{error}</FormMessage>
        )}

        <Button size="lg" onClick={() => submit(false)} disabled={pending || !!closedReason || !service}>
          {pending ? "Sedang mengambil nomor…" : "Konfirmasi & ambil nomor"}
        </Button>
        <p className="text-[13px] text-muted-foreground">
          Belum datang {shop.skipAfterMin} menit setelah dipanggil? Nomormu bisa dilewati.
        </p>
      </aside>

      <Dialog open={confirmReplace} onOpenChange={setConfirmReplace}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kamu masih punya antrean aktif</DialogTitle>
            <DialogDescription>
              {activeTicket
                ? `Nomor ${activeTicket.ticketNo} di ${activeTicket.shopName} akan dibatalkan dan diganti dengan antrean baru.`
                : "Antrean lamamu akan dibatalkan dan diganti dengan antrean baru."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Batal</Button>
            </DialogClose>
            <Button onClick={() => submit(true)} disabled={pending}>
              {pending ? "Mengganti…" : "Ganti antrean"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
