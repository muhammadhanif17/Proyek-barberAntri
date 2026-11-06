"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellRing, Check, Navigation, Ticket } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";

import { EmptyState } from "@/components/common/empty-state";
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
import type { NotifyPrefs } from "@/lib/data/me";
import { formatRupiah } from "@/lib/format";
import { directionsUrl, formatClock, type MyTicket } from "@/lib/queue";
import { cancelMyTicket, finishMyTicket } from "@/lib/actions/antrean";
import { useQueueUpdates } from "@/lib/realtime/use-queue-updates";
import { createClient } from "@/lib/supabase/client";
import { RatingDialog, type RatingTarget } from "./rating-dialog";

type Props = { initialTicket: MyTicket | null; prefs: NotifyPrefs };

export function MyTicketView({ initialTicket, prefs }: Props) {
  const router = useRouter();
  const [ticket, setTicket] = useState(initialTicket);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [rating, setRating] = useState<RatingTarget | null>(null);
  const [ended, setEnded] = useState<"skipped" | "cancelled" | null>(null);
  const [pending, startTransition] = useTransition();
  const previous = useRef(initialTicket);

  const reload = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("my_active_ticket");
    if (error) return;
    const next = (data as MyTicket | null) ?? null;
    const prev = previous.current;
    previous.current = next;
    setTicket(next);

    // Notifikasi di dalam aplikasi (sesuai pengaturan di Profil).
    if (prev && next && prev.id === next.id) {
      if (prev.status === "waiting" && next.status !== "waiting" && prefs.notifyCalled) {
        toast.success(`Giliranmu sekarang! Kapster memanggil ${next.ticketNo}.`, { duration: 12_000 });
        navigator.vibrate?.([200, 100, 200]);
      } else if (prev.peopleAhead > 2 && next.peopleAhead <= 2 && next.status === "waiting" && prefs.notifyNear) {
        toast(`Tinggal ${next.peopleAhead} antrean lagi. Siap-siap berangkat ya.`, { duration: 10_000 });
      }
    }

    // Tiket hilang dari daftar aktif: selesai dilayani, dilewati, atau dibatalkan barbershop.
    if (prev && (!next || next.id !== prev.id)) {
      const { data: old } = await supabase.from("queue_tickets").select("status").eq("id", prev.id).maybeSingle();
      if (old?.status === "done") setRating({ ticketId: prev.id, shopId: prev.shopId, shopName: prev.shopName });
      else if (old?.status === "skipped" || old?.status === "cancelled") setEnded(old.status);
    }
  }, [prefs.notifyCalled, prefs.notifyNear]);

  useQueueUpdates(reload, { shopIds: ticket ? [ticket.shopId] : undefined, intervalMs: 20_000 });

  // Data dari server bisa lebih baru (mis. setelah ambil antrean) -> pakai itu.
  useEffect(() => {
    previous.current = initialTicket;
    const id = setTimeout(() => setTicket(initialTicket), 0);
    return () => clearTimeout(id);
  }, [initialTicket]);

  function cancel() {
    if (!ticket) return;
    startTransition(async () => {
      const result = await cancelMyTicket(ticket.id);
      setConfirmCancel(false);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(`Antrean ${ticket.ticketNo} dibatalkan`);
      previous.current = null;
      setTicket(null);
    });
  }

  function finish() {
    if (!ticket) return;
    startTransition(async () => {
      const result = await finishMyTicket(ticket.id);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      previous.current = null;
      setTicket(null);
      setRating({ ticketId: ticket.id, shopId: ticket.shopId, shopName: ticket.shopName });
    });
  }

  const ratingDialog = (
    <RatingDialog
      target={rating}
      onClose={() => {
        setRating(null);
        router.push("/riwayat");
      }}
    />
  );

  if (!ticket) {
    return (
      <>
        {ended && (
          <SectionCard title={ended === "skipped" ? "Nomormu dilewati" : "Antreanmu dibatalkan"}>
            <p className="text-sm text-muted-foreground">
              {ended === "skipped"
                ? "Barbershop melewati nomormu karena belum datang setelah dipanggil. Kamu bisa ambil antrean lagi."
                : "Barbershop membatalkan antreanmu. Kamu bisa ambil antrean lagi."}
            </p>
          </SectionCard>
        )}
        <EmptyState
          icon={Ticket}
          title="Belum ada antrean aktif"
          description="Cari barbershop di peta, lalu ambil nomor tanpa harus datang dulu."
          action={
            <Button asChild>
              <Link href="/peta">Cari barbershop</Link>
            </Button>
          }
        />
        {ratingDialog}
      </>
    );
  }

  const called = ticket.status !== "waiting";
  const progress = called
    ? 100
    : ticket.aheadAtTake > 0
      ? Math.round(((ticket.aheadAtTake - ticket.peopleAhead) / ticket.aheadAtTake) * 100)
      : 100;
  const steps = [
    { label: "Nomor diambil", time: formatClock(ticket.createdAt), state: "done" as const },
    { label: "Menunggu", time: called ? "Selesai" : "Sekarang", state: called ? ("done" as const) : ("current" as const) },
    {
      label: "Dipanggil",
      time: called && ticket.calledAt ? formatClock(ticket.calledAt) : "Belum",
      state: called ? ("current" as const) : ("todo" as const),
    },
    { label: "Selesai", time: "Belum", state: "todo" as const },
  ];

  return (
    <div className="flex flex-col gap-5">
      {called && (
        <div role="status" className="flex flex-col gap-3 rounded-card-lg bg-success p-5 text-surface tablet:flex-row tablet:items-center tablet:justify-between">
          <div className="flex items-start gap-3">
            <BellRing className="mt-0.5 size-6 shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <span className="font-heading text-xl font-bold">Giliranmu sekarang!</span>
              <span className="text-sm text-surface/90">
                Kapster sudah memanggil {ticket.ticketNo}. Segera ke kursi, ya.
              </span>
            </div>
          </div>
          <Button variant="outline" className="border-surface bg-surface text-success-text hover:bg-success-soft" onClick={finish} disabled={pending}>
            <Check aria-hidden="true" />
            Sudah selesai dilayani
          </Button>
        </div>
      )}

      <section className="flex flex-wrap items-center justify-between gap-6 rounded-ticket bg-ink p-6 text-bg tablet:p-8">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-bg/80">Nomor antreanmu di {ticket.shopName}</span>
          <span className="font-heading text-[64px] leading-none font-bold tracking-tight text-highlight desktop:text-[88px]">
            {ticket.ticketNo}
          </span>
        </div>
        <dl className="grid grid-cols-2 gap-3">
          <div className="rounded-button bg-ink-2 px-4 py-3">
            <dt className="text-xs text-bg/70">Di depanmu</dt>
            <dd className="font-heading text-2xl font-bold">{called ? "—" : `${ticket.peopleAhead} orang`}</dd>
          </div>
          <div className="rounded-button bg-ink-2 px-4 py-3">
            <dt className="text-xs text-bg/70">Estimasi</dt>
            <dd className="font-heading text-2xl font-bold">{called ? "Sekarang" : `±${ticket.estWaitMin} mnt`}</dd>
          </div>
        </dl>
      </section>

      <SectionCard title="Progres antrean">
        <div className="flex flex-col gap-2">
          <div
            className="h-2.5 overflow-hidden rounded-full bg-border"
            role="progressbar"
            aria-label="Progres antrean"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
          >
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
          </div>
          <span className="text-[13px] text-muted-foreground">
            Sedang dilayani: {called ? ticket.ticketNo : (ticket.servingTicketNo ?? "belum ada")}
          </span>
        </div>
        <ol className="grid grid-cols-2 gap-2.5 tablet:grid-cols-4">
          {steps.map((step) => (
            <li key={step.label} className="flex items-center gap-2.5 rounded-button bg-bg p-3">
              <span
                className={cn(
                  "size-4 shrink-0 rounded-full",
                  step.state === "done" && "bg-success",
                  step.state === "current" && "bg-primary ring-4 ring-danger-soft",
                  step.state === "todo" && "bg-border",
                )}
                aria-hidden="true"
              />
              <span className="flex flex-col">
                <span className="text-sm font-semibold">{step.label}</span>
                <span className="text-xs text-muted-foreground">{step.time}</span>
              </span>
            </li>
          ))}
        </ol>
      </SectionCard>

      <SectionCard title="Detail antrean">
        <dl className="grid gap-3 text-sm tablet:grid-cols-2">
          {[
            ["Layanan", `${ticket.serviceName} · ±${ticket.durationMin} mnt`],
            ["Kapster", ticket.barberName ?? "Siapa saja"],
            ["Harga", `${formatRupiah(ticket.price)} · bayar di tempat`],
            ["Alamat", ticket.address],
            ...(ticket.note ? [["Catatan", ticket.note]] : []),
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col gap-0.5">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={directionsUrl(ticket.lat, ticket.lng)} target="_blank" rel="noopener noreferrer">
              <Navigation aria-hidden="true" />
              Petunjuk arah
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/barbershop/${ticket.shopId}`}>Lihat barbershop</Link>
          </Button>
        </div>
      </SectionCard>

      {!called && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-card-lg border border-border bg-surface p-4 tablet:p-5">
          <p className="text-sm text-muted-foreground">Berhalangan? Batalkan agar giliranmu dipakai orang lain.</p>
          <Button variant="destructive" onClick={() => setConfirmCancel(true)}>
            Batalkan
          </Button>
        </section>
      )}

      <Dialog open={confirmCancel} onOpenChange={setConfirmCancel}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Batalkan antrean {ticket.ticketNo}?</DialogTitle>
            <DialogDescription>Nomormu akan dilepas dan tidak bisa dikembalikan.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Tidak jadi</Button>
            </DialogClose>
            <Button variant="destructive" onClick={cancel} disabled={pending}>
              {pending ? "Membatalkan…" : "Ya, batalkan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {ratingDialog}
    </div>
  );
}
