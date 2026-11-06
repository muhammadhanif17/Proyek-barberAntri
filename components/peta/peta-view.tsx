"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { LocateFixed, Search, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";

import { StatusBadge } from "@/components/shop/status-badge";
import { Button } from "@/components/ui/button";
import { fetchQueueSnapshot, type ShopFlags } from "@/lib/realtime/queue-snapshot";
import type { ShopListItem } from "@/lib/data/shops";
import { CROWD_COLOR, CROWD_LABEL, crowdLevel, distanceKm, EMPTY_SUMMARY, type QueueSummary } from "@/lib/queue";
import { useQueueUpdates } from "@/lib/realtime/use-queue-updates";
import { useUserLocation } from "@/lib/hooks/use-user-location";
import { ShopCard } from "./shop-card";

const ShopsMap = dynamic(() => import("./shops-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Memuat peta…</div>
  ),
});

type Sort = "antrean" | "jarak" | null;

export function PetaView({
  shops: initialShops,
  initialSummaries,
}: {
  shops: ShopListItem[];
  initialSummaries: Record<string, QueueSummary>;
}) {
  const [summaries, setSummaries] = useState(initialSummaries);
  const [flags, setFlags] = useState<Record<string, ShopFlags>>({});
  const { location, status: locationStatus, locate } = useUserLocation();

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("antrean");
  const [openOnly, setOpenOnly] = useState(false);
  const [topRated, setTopRated] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [phoneView, setPhoneView] = useState<"list" | "map">("list");
  const [recenterSignal, setRecenterSignal] = useState(0);

  // Antrean berubah di database -> ambil ulang angka antrean & status toko.
  useQueueUpdates(async () => {
    const snapshot = await fetchQueueSnapshot();
    if (snapshot) {
      setSummaries(snapshot.summaries);
      setFlags(snapshot.flags);
    }
  });

  const shops = useMemo(
    () => initialShops.map((shop) => (flags[shop.id] ? { ...shop, ...flags[shop.id] } : shop)),
    [initialShops, flags],
  );
  const summaryOf = (id: string) => summaries[id] ?? EMPTY_SUMMARY;
  const distances = useMemo(() => {
    const result: Record<string, number> = {};
    if (location) for (const shop of shops) result[shop.id] = distanceKm(location, shop);
    return result;
  }, [shops, location]);

  const visibleShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = shops.filter((shop) => shop.name.toLowerCase().includes(q));
    if (openOnly) list = list.filter((shop) => shop.isOpen);
    if (topRated) list = list.filter((shop) => shop.rating >= 4.5);
    if (sort === "antrean") {
      list = [...list].sort((a, b) =>
        a.isOpen === b.isOpen
          ? (summaries[a.id]?.waitingCount ?? 0) - (summaries[b.id]?.waitingCount ?? 0)
          : a.isOpen
            ? -1
            : 1,
      );
    } else if (sort === "jarak" && location) {
      list = [...list].sort((a, b) => (distances[a.id] ?? 0) - (distances[b.id] ?? 0));
    }
    return list;
  }, [shops, query, openOnly, topRated, sort, summaries, distances, location]);

  function selectShop(id: string, fromList: boolean) {
    setSelectedId(id);
    if (fromList && window.matchMedia("(max-width: 699px)").matches) setPhoneView("map");
  }

  function chooseSort(next: Sort) {
    if (next === "jarak" && !location) {
      locate();
      if (locationStatus === "denied") {
        toast.error("Izinkan akses lokasi di browser supaya bisa urut dari yang terdekat.");
        return;
      }
    }
    setSort((current) => (current === next ? null : next));
  }

  function recenter() {
    if (!location) {
      locate();
      if (locationStatus === "denied") toast.error("Akses lokasi ditolak. Izinkan lokasi di pengaturan browser.");
      return;
    }
    setRecenterSignal((n) => n + 1);
  }

  const chips = [
    { label: "Antrean tersedikit", active: sort === "antrean", onClick: () => chooseSort("antrean") },
    { label: "Terdekat", active: sort === "jarak", onClick: () => chooseSort("jarak") },
    { label: "Buka sekarang", active: openOnly, onClick: () => setOpenOnly((v) => !v) },
    { label: "Rating 4.5+", active: topRated, onClick: () => setTopRated((v) => !v) },
  ];

  const selected = shops.find((shop) => shop.id === selectedId);

  return (
    <div className="flex flex-1 flex-col desktop:flex-row">
      {/* ---------- Kolom daftar ---------- */}
      <div className="flex flex-col desktop:w-[420px] desktop:shrink-0">
        <div className="flex flex-col gap-3.5 px-4 pt-4 tablet:px-6 tablet:pt-6 desktop:pt-7">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-[26px] leading-tight font-bold tracking-tight tablet:text-[32px]">Cari barbershop</h1>
            <p className="text-sm text-muted-foreground">Lihat antrean barbershop di sekitarmu secara real-time.</p>
          </div>
          <label className="relative block">
            <span className="sr-only">Cari nama barbershop</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama barbershop"
              className="h-12 w-full rounded-input border border-input bg-surface pr-3.5 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 tablet:text-[15px]"
            />
          </label>
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 tablet:mx-0 tablet:flex-wrap tablet:px-0">
            {chips.map((chip) => (
              <button
                key={chip.label}
                type="button"
                aria-pressed={chip.active}
                onClick={chip.onClick}
                className={cn(
                  "h-9 shrink-0 rounded-full border px-3.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
                  chip.active ? "border-ink bg-ink text-surface" : "border-input bg-surface text-ink hover:border-ink",
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
          {/* HP: pilih tampilan daftar atau peta */}
          <div className="grid grid-cols-2 gap-1.5 rounded-button bg-border p-1.5 tablet:hidden" role="radiogroup" aria-label="Tampilan">
            {(["list", "map"] as const).map((view) => (
              <button
                key={view}
                type="button"
                role="radio"
                aria-checked={phoneView === view}
                onClick={() => setPhoneView(view)}
                className={cn(
                  "h-10 rounded-input text-sm font-semibold",
                  phoneView === view ? "bg-surface text-ink shadow-sm" : "text-muted-foreground",
                )}
              >
                {view === "list" ? "Daftar" : "Peta"}
              </button>
            ))}
          </div>
        </div>

        <div
          className={cn(
            "flex flex-col gap-2.5 p-4 tablet:px-6 desktop:pb-7",
            phoneView === "map" && "hidden tablet:flex",
          )}
        >
          {visibleShops.length === 0 ? (
            <p className="rounded-card border border-border bg-surface p-4 text-sm text-muted-foreground">
              Tidak ada barbershop yang cocok. Coba ubah filter.
            </p>
          ) : (
            visibleShops.map((shop) => (
              <ShopCard
                key={shop.id}
                shop={shop}
                summary={summaryOf(shop.id)}
                distanceKm={distances[shop.id] ?? null}
                selected={shop.id === selectedId}
                onSelect={() => selectShop(shop.id, true)}
              />
            ))
          )}
          {locationStatus === "denied" && (
            <p className="text-[13px] text-muted-foreground">
              Izinkan akses lokasi di browser untuk melihat jarak ke barbershop.
            </p>
          )}
        </div>
      </div>

      {/* ---------- Peta ---------- */}
      <div
        className={cn(
          "relative isolate mx-4 mb-4 h-[520px] overflow-hidden rounded-card-lg border border-border bg-bg",
          "tablet:order-first tablet:mx-0 tablet:mb-0 tablet:h-[440px] tablet:rounded-none tablet:border-0 tablet:border-b",
          "desktop:sticky desktop:top-0 desktop:order-none desktop:h-dvh desktop:flex-1 desktop:border-b-0 desktop:border-l",
          phoneView === "list" && "hidden tablet:block",
        )}
      >
        <ShopsMap
          shops={visibleShops}
          summaries={summaries}
          selectedId={selectedId}
          onSelect={(id) => selectShop(id, false)}
          userLocation={location}
          recenterSignal={recenterSignal}
        />

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={recenter}
          aria-label="Pusatkan ke lokasiku"
          className="absolute top-3 right-3 z-[1000] shadow-md"
        >
          <LocateFixed aria-hidden="true" />
        </Button>

        <ul className="absolute top-3 left-14 z-[1000] flex flex-wrap gap-x-3 gap-y-1 rounded-input bg-surface/95 px-2.5 py-1.5 text-xs font-semibold shadow-md">
          {(["sepi", "sedang", "ramai", "tutup"] as const).map((level) => (
            <li key={level} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: CROWD_COLOR[level] }} aria-hidden="true" />
              {CROWD_LABEL[level]}
            </li>
          ))}
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-map-me" aria-hidden="true" />
            Kamu
          </li>
        </ul>

        {selected && (
          <SelectedShopCard
            shop={selected}
            summary={summaryOf(selected.id)}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>
    </div>
  );
}

function SelectedShopCard({
  shop,
  summary,
  onClose,
}: {
  shop: ShopListItem;
  summary: QueueSummary;
  onClose: () => void;
}) {
  const canQueue = shop.isOpen && shop.acceptOnline;
  return (
    <div className="absolute right-3 bottom-7 left-3 z-[1000] flex max-w-[420px] flex-col gap-3 rounded-card bg-surface p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-heading text-lg font-bold">{shop.name}</span>
          <span className="truncate text-[13px] text-muted-foreground">{shop.address}</span>
        </div>
        <div className="flex items-center gap-1">
          <StatusBadge level={crowdLevel(summary.waitingCount, shop.isOpen)} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup ringkasan"
            className="flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-bg"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-2 text-center">
        {[
          ["Dilayani", summary.servingTicketNo ?? "—"],
          ["Menunggu", String(summary.waitingCount)],
          ["Estimasi", shop.isOpen ? `±${summary.estWaitMin} mnt` : "—"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-input bg-bg px-2 py-2">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-heading text-base font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid grid-cols-2 gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={`/barbershop/${shop.id}`}>Lihat detail</Link>
        </Button>
        {canQueue ? (
          <Button asChild size="sm">
            <Link href={`/barbershop/${shop.id}/ambil`}>Ambil antrean</Link>
          </Button>
        ) : (
          <Button size="sm" disabled>
            {shop.isOpen ? "Online dijeda" : "Tutup"}
          </Button>
        )}
      </div>
    </div>
  );
}
