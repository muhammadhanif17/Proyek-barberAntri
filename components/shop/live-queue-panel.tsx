"use client";

import { useState } from "react";
import Link from "next/link";
import { Radio } from "lucide-react";

import { Button } from "@/components/ui/button";
import { fetchQueueSnapshot } from "@/lib/realtime/queue-snapshot";
import { EMPTY_SUMMARY, type QueueSummary } from "@/lib/queue";
import { useQueueUpdates } from "@/lib/realtime/use-queue-updates";

type Props = {
  shopId: string;
  initialSummary: QueueSummary | undefined;
  initialIsOpen: boolean;
  initialAcceptOnline: boolean;
  /** Mitra tidak bisa ambil antrean, jadi tombolnya disembunyikan. */
  canTakeTicket: boolean;
};

/** Panel gelap "Antrean live" di halaman detail barbershop. */
export function LiveQueuePanel({ shopId, initialSummary, initialIsOpen, initialAcceptOnline, canTakeTicket }: Props) {
  const [summary, setSummary] = useState(initialSummary ?? EMPTY_SUMMARY);
  const [flags, setFlags] = useState({ isOpen: initialIsOpen, acceptOnline: initialAcceptOnline });

  useQueueUpdates(
    async () => {
      const snapshot = await fetchQueueSnapshot([shopId]);
      if (!snapshot) return;
      setSummary(snapshot.summaries[shopId] ?? EMPTY_SUMMARY);
      if (snapshot.flags[shopId]) setFlags(snapshot.flags[shopId]);
    },
    { shopIds: [shopId] },
  );

  const unavailableReason = !flags.isOpen
    ? "Barbershop sedang tutup."
    : !flags.acceptOnline
      ? "Antrean online sedang dijeda. Datang langsung atau coba lagi nanti."
      : null;

  return (
    <aside className="flex flex-col gap-3.5 rounded-card-lg bg-ink p-5 text-bg" aria-labelledby="antrean-live">
      <div className="flex items-center justify-between gap-2">
        <h2 id="antrean-live" className="text-lg font-bold">
          Antrean live
        </h2>
        <span className="flex items-center gap-1.5 rounded-full bg-ink-2 px-2.5 py-1 text-xs font-semibold text-highlight">
          <Radio className="size-3.5" aria-hidden="true" />
          Real-time
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-2.5">
        <div className="rounded-button bg-ink-2 p-3">
          <dt className="text-xs text-bg/70">Sedang dilayani</dt>
          <dd className="font-heading text-2xl font-bold text-highlight">{summary.servingTicketNo ?? "—"}</dd>
        </div>
        <div className="rounded-button bg-ink-2 p-3">
          <dt className="text-xs text-bg/70">Menunggu</dt>
          <dd className="font-heading text-2xl font-bold">{summary.waitingCount} orang</dd>
        </div>
      </dl>
      <div className="flex flex-col gap-0.5">
        <span className="text-[13px] text-bg/70">Perkiraan giliranmu kalau ambil sekarang</span>
        <span className="font-heading text-[26px] leading-tight font-bold">
          {flags.isOpen ? `±${summary.estWaitMin} menit` : "—"}
        </span>
      </div>
      {canTakeTicket &&
        (unavailableReason ? (
          <p className="rounded-button bg-ink-2 p-3 text-sm text-bg/90">{unavailableReason}</p>
        ) : (
          <Button asChild size="lg">
            <Link href={`/barbershop/${shopId}/ambil`}>Ambil antrean</Link>
          </Button>
        ))}
      <p className="text-xs text-bg/70">Notifikasi dikirim saat tinggal 2 antrean lagi.</p>
    </aside>
  );
}
