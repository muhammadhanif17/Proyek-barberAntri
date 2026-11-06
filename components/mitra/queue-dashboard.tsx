"use client";

import { useActionState, useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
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
import type { FormState } from "@/lib/validation";
import type { ShopService } from "@/lib/data/mitra";
import { formatRupiah } from "@/lib/format";
import { formatClock, OWNER_TICKET_COLUMNS, type OwnerTicket, todayWib, toOwnerTickets } from "@/lib/queue";
import { addWalkin, callNext, recallTicket, setAcceptOnline, skipTicket } from "@/lib/actions/antrean";
import { useQueueUpdates } from "@/lib/realtime/use-queue-updates";
import { createClient } from "@/lib/supabase/client";
import { SectionCard } from "@/components/common/section-card";

type Props = {
  shop: { id: string; isOpen: boolean; acceptOnline: boolean };
  services: ShopService[];
  initialTickets: OwnerTicket[];
};

function todayLabel() {
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

function SourceBadge({ source }: { source: OwnerTicket["source"] }) {
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
        source === "app" ? "bg-success-soft text-success-text" : "bg-border text-muted-foreground",
      )}
    >
      {source === "app" ? "Aplikasi" : "Walk-in"}
    </span>
  );
}

export function QueueDashboard({ shop, services, initialTickets }: Props) {
  const [tickets, setTickets] = useState(initialTickets);
  const [acceptOnline, setAcceptOnlineState] = useState(shop.acceptOnline);
  const [walkinOpen, setWalkinOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  // Waktu sekarang untuk menghitung sisa layanan; diperbarui tiap 30 detik.
  const [nowMs, setNowMs] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const first = setTimeout(tick, 0);
    const interval = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
  }, []);

  const reload = useCallback(async () => {
    const supabase = createClient();
    const [ticketRes, shopRes] = await Promise.all([
      supabase
        .from("queue_tickets")
        .select(OWNER_TICKET_COLUMNS)
        .eq("barbershop_id", shop.id)
        .eq("queue_date", todayWib())
        .order("created_at"),
      supabase.from("barbershops").select("accept_online").eq("id", shop.id).maybeSingle(),
    ]);
    if (!ticketRes.error) setTickets(toOwnerTickets(ticketRes.data));
    if (shopRes.data) setAcceptOnlineState(shopRes.data.accept_online);
  }, [shop.id]);

  useQueueUpdates(reload, { shopIds: [shop.id], intervalMs: 20_000 });

  const waiting = tickets.filter((t) => t.status === "waiting");
  const current = [...tickets]
    .filter((t) => t.status === "called" || t.status === "serving")
    .sort((a, b) => (b.calledAt ?? "").localeCompare(a.calledAt ?? ""))[0];
  const doneCount = tickets.filter((t) => t.status === "done").length;
  const counted = tickets.filter((t) => t.status !== "cancelled");
  const appShare = counted.length ? Math.round((counted.filter((t) => t.source === "app").length / counted.length) * 100) : 0;
  const remainingCurrent = !current
    ? 0
    : current.calledAt && nowMs !== null
      ? Math.max(current.durationMin - Math.floor((nowMs - new Date(current.calledAt).getTime()) / 60_000), 0)
      : current.durationMin;
  const totalEta = waiting.reduce((sum, t) => sum + t.durationMin, 0) + remainingCurrent;
  const next = waiting[0];

  function run(action: () => Promise<{ ok: boolean; message?: string }>, success: string) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) toast.error(result.message ?? "Belum berhasil. Coba lagi ya.");
      else toast.success(success);
      await reload();
    });
  }

  function handleCallNext() {
    startTransition(async () => {
      const result = await callNext();
      if (!result.ok) toast.error(result.message);
      else toast.success(result.data?.called ? `Memanggil ${result.data.called}` : "Antrean sudah habis");
      await reload();
    });
  }

  function toggleOnline() {
    const nextValue = !acceptOnline;
    setAcceptOnlineState(nextValue);
    startTransition(async () => {
      const result = await setAcceptOnline(nextValue);
      if (!result.ok) {
        setAcceptOnlineState(!nextValue);
        toast.error(result.message);
      } else {
        toast.success(nextValue ? "Antrean online aktif lagi" : "Antrean online dijeda");
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-[26px] leading-tight font-bold tracking-tight tablet:text-[30px]">Antrean hari ini</h1>
          <p className="text-sm text-muted-foreground">{todayLabel()} · update real-time</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleOnline}
            aria-pressed={acceptOnline}
            className={cn(acceptOnline ? "border-success/40" : "border-warning bg-warning-soft text-warning-text hover:bg-warning-soft/70")}
          >
            <span
              className={cn("size-2.5 rounded-full", acceptOnline ? "bg-success" : "bg-warning")}
              aria-hidden="true"
            />
            Antrean online: {acceptOnline ? "aktif" : "dijeda"}
          </Button>
          <Button variant="ink" size="sm" onClick={() => setWalkinOpen(true)} disabled={services.length === 0}>
            <Plus aria-hidden="true" />
            Tambah walk-in
          </Button>
        </div>
      </div>

      {!shop.isOpen && (
        <FormMessage tone="warning" title="Toko sedang tutup">
          Pelanggan belum bisa ambil antrean online. Buka toko di{" "}
          <Link href="/mitra/pengaturan" className="font-semibold underline">
            Pengaturan
          </Link>
          .
        </FormMessage>
      )}
      {shop.isOpen && !acceptOnline && (
        <FormMessage tone="warning" title="Antrean online dijeda.">
          Pelanggan di aplikasi melihat barbershop-mu &quot;Antrean dijeda&quot;. Walk-in tetap bisa ditambahkan.
        </FormMessage>
      )}

      <dl className="grid grid-cols-2 gap-3 tablet:grid-cols-4">
        {[
          ["Menunggu", `${waiting.length}`],
          ["Selesai", `${doneCount}`],
          ["Estimasi antrean", `±${totalEta} mnt`],
          ["Dari aplikasi", `${appShare}%`],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col gap-1 rounded-card border border-border bg-surface p-4">
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className="font-heading text-[28px] leading-none font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="flex flex-col gap-4 rounded-card-lg bg-ink p-5 text-bg tablet:p-6" aria-labelledby="dilayani">
        <h2 id="dilayani" className="text-sm font-semibold text-bg/80">
          Sedang dilayani
        </h2>
        {current ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="font-heading text-5xl leading-none font-bold text-highlight">{current.ticketNo}</span>
                <span className="text-sm">
                  {current.customerName} · {current.serviceName}
                  {current.barberName ? ` · ${current.barberName}` : ""}
                </span>
                {current.note && <span className="text-[13px] text-bg/80">Catatan: {current.note}</span>}
              </div>
              <div className="flex items-center gap-2">
                <SourceBadge source={current.source} />
                {current.calledAt && <span className="text-xs text-bg/70">dipanggil {formatClock(current.calledAt)}</span>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleCallNext} disabled={pending}>
                {next ? `Selesai & panggil ${next.ticketNo}` : "Selesai"}
              </Button>
              <Button
                variant="outline"
                className="border-ink-2 bg-ink-2 text-bg hover:bg-ink-2/70 hover:text-bg"
                disabled={pending}
                onClick={() => run(() => recallTicket(current.id), `Memanggil ulang ${current.ticketNo}`)}
              >
                Panggil ulang
              </Button>
              <Button
                variant="ghost"
                className="text-bg/80 hover:bg-ink-2 hover:text-bg"
                disabled={pending}
                onClick={() => run(() => skipTicket(current.id), `${current.ticketNo} dilewati`)}
              >
                Lewati (tidak datang)
              </Button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-bg/90">Kursi kosong. Panggil pelanggan berikutnya.</p>
            <Button onClick={handleCallNext} disabled={pending || !next}>
              {next ? `Panggil ${next.ticketNo}` : "Belum ada antrean"}
            </Button>
          </div>
        )}
      </section>

      <SectionCard title="Antrean berikutnya" description={`${waiting.length} orang menunggu`}>
        {waiting.length === 0 ? (
          <p className="rounded-card bg-bg p-4 text-sm text-muted-foreground">
            Belum ada antrean. Pelanggan baru muncul di sini otomatis.
          </p>
        ) : (
          <ul className="flex flex-col">
            {waiting.map((ticket) => (
              <li
                key={ticket.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border py-3 first:border-t-0 first:pt-0"
              >
                <span className="w-16 font-heading text-lg font-bold">{ticket.ticketNo}</span>
                <span className="flex min-w-40 flex-1 flex-col gap-0.5">
                  <span className="font-semibold">{ticket.customerName}</span>
                  <span className="text-[13px] text-muted-foreground">
                    {ticket.serviceName}
                    {ticket.barberName ? ` · ${ticket.barberName}` : ""} · ambil {formatClock(ticket.createdAt)}
                  </span>
                </span>
                <SourceBadge source={ticket.source} />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => run(() => skipTicket(ticket.id), `${ticket.ticketNo} dilewati`)}
                >
                  Lewati
                </Button>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <Dialog open={walkinOpen} onOpenChange={setWalkinOpen}>
        <DialogContent>
          {walkinOpen && (
            <WalkinForm
              services={services}
              onDone={async (ticketNo) => {
                setWalkinOpen(false);
                toast.success(`Walk-in ${ticketNo} ditambahkan`);
                await reload();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function WalkinForm({ services, onDone }: { services: ShopService[]; onDone: (ticketNo: string) => void }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(async (prev, formData) => {
    const result = await addWalkin(prev, formData);
    if (result.success && result.message) onDone(result.message);
    return result;
  }, {});

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>Tambah pelanggan walk-in</DialogTitle>
        <DialogDescription>Untuk pelanggan yang datang langsung tanpa aplikasi.</DialogDescription>
      </DialogHeader>
      {state.message && !state.success && <FormMessage tone="error">{state.message}</FormMessage>}
      <FormField
        id="walkin-name"
        name="name"
        label="Nama pelanggan (opsional)"
        placeholder="Kosongkan untuk 'Walk-in'"
        maxLength={60}
        defaultValue={state.values?.name}
        error={state.errors?.name}
      />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="walkin-service">Layanan</Label>
        <select
          id="walkin-service"
          name="serviceId"
          defaultValue={state.values?.serviceId ?? services[0]?.id}
          className="h-12 w-full rounded-input border border-input bg-surface px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 tablet:text-[15px]"
        >
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name} · {service.durationMin} mnt · {formatRupiah(service.price)}
              {service.isVisible ? "" : " (disembunyikan)"}
            </option>
          ))}
        </select>
        {state.errors?.serviceId && (
          <p className="text-[13px] font-semibold text-destructive">{state.errors.serviceId}</p>
        )}
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Batal
          </Button>
        </DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? "Menambahkan…" : "Tambah ke antrean"}
        </Button>
      </DialogFooter>
    </form>
  );
}
