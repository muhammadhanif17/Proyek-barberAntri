import Link from "next/link";

// Kartu info di sidebar desktop (>= 1100px).

export function ActiveTicketCard({
  ticketNo,
  shopName,
  peopleAhead,
  called,
}: {
  ticketNo: string;
  shopName: string;
  peopleAhead: number;
  called: boolean;
}) {
  return (
    <Link
      href="/antrean"
      className="flex flex-col gap-0.5 rounded-button bg-ink-2 p-3.5 transition-opacity hover:opacity-90"
    >
      <span className="text-xs text-bg/70">Antrean aktif · {shopName}</span>
      <span className="font-heading text-[22px] font-bold text-highlight">{ticketNo}</span>
      <span className="text-xs text-bg/90">{called ? "Giliranmu sekarang!" : `${peopleAhead} orang di depanmu`}</span>
    </Link>
  );
}

export function ShopInfoCard({ shopName, statusText }: { shopName: string; statusText: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-button bg-ink-2 p-3.5">
      <span className="text-sm font-semibold text-bg">{shopName}</span>
      <span className="text-xs text-bg/70">{statusText}</span>
    </div>
  );
}
