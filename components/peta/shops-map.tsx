"use client";

// Peta berisi pin barbershop (angka = orang menunggu, warna = keramaian) dan
// titik biru lokasi pengguna. Hanya dimuat di browser (lihat peta-view.tsx).

import { useEffect, useRef, useState } from "react";
import L from "leaflet";

import { createBaseMap, mapIsVisible, watchMapSize } from "@/components/map/leaflet-base";
import type { ShopListItem } from "@/lib/data/shops";
import { DEFAULT_CENTER, type LatLng } from "@/lib/geo";
import { CROWD_COLOR, crowdLevel, EMPTY_SUMMARY, type QueueSummary } from "@/lib/queue";

type Props = {
  shops: ShopListItem[];
  summaries: Record<string, QueueSummary>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  userLocation: LatLng | null;
  /** Naik setiap kali tombol "pusatkan lokasi" ditekan. */
  recenterSignal: number;
};

type FlyTarget = { lat: number; lng: number; zoom?: number };

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function pinIcon(count: number, color: string, selected: boolean, label: string) {
  const size = selected ? 50 : 40;
  return L.divIcon({
    className: "",
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `<div role="img" aria-label="${escapeHtml(label)}" style="width:${size}px;height:${size}px;border-radius:999px;border:3px solid #fff;background:${color};color:#fff;display:flex;align-items:center;justify-content:center;font:700 ${selected ? 17 : 14}px Inter,system-ui,sans-serif;box-shadow:0 4px 12px rgba(0,0,0,.25)">${count}</div>`,
  });
}

export default function ShopsMap({ shops, summaries, selectedId, onSelect, userLocation, recenterSignal }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef(new Map<string, L.Marker>());
  const meRef = useRef<L.CircleMarker | null>(null);
  const pendingFly = useRef<FlyTarget | null>(null);
  const fittedRef = useRef(false);
  // Naik setiap kali peta (dibuat ulang) siap, supaya pin digambar ulang.
  const [mapVersion, setMapVersion] = useState(0);

  // Nilai terbaru untuk dipakai di dalam callback Leaflet.
  const latest = useRef({ shops, userLocation, onSelect });
  useEffect(() => {
    latest.current = { shops, userLocation, onSelect };
  });

  // Atur posisi: pertama kali terlihat -> muat semua pin; lalu jalankan
  // perpindahan yang tertunda (pilih toko / pusatkan lokasi).
  const settle = useRef(() => {});
  useEffect(() => {
    settle.current = () => {
      const map = mapRef.current;
      if (!map || !mapIsVisible(map)) return;
      if (!fittedRef.current) {
        const { shops: currentShops, userLocation: me } = latest.current;
        const points: [number, number][] = [
          ...currentShops.map((s) => [s.lat, s.lng] as [number, number]),
          ...(me ? [[me.lat, me.lng] as [number, number]] : []),
        ];
        if (points.length > 0) {
          fittedRef.current = true;
          if (points.length === 1) map.setView(points[0], 15);
          else map.fitBounds(L.latLngBounds(points), { padding: [56, 56], maxZoom: 15 });
        }
      }
      const target = pendingFly.current;
      if (target) {
        pendingFly.current = null;
        map.flyTo([target.lat, target.lng], target.zoom ?? Math.max(map.getZoom(), 15), { duration: 0.5 });
      }
    };
  });

  // 1. Buat peta saat tampil, bongkar saat disembunyikan/ditinggalkan.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const map = createBaseMap(container, { center: DEFAULT_CENTER, zoom: 14, scrollWheelZoom: true });
    mapRef.current = map;
    fittedRef.current = false;
    const markers = markersRef.current;
    const stopWatching = watchMapSize(map, () => settle.current());
    const ready = requestAnimationFrame(() => {
      setMapVersion((v) => v + 1);
      settle.current();
    });
    return () => {
      cancelAnimationFrame(ready);
      stopWatching();
      markers.clear();
      meRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, []);

  // 2. Pin barbershop.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = markersRef.current;
    const ids = new Set(shops.map((s) => s.id));
    for (const [id, marker] of markers) {
      if (!ids.has(id)) {
        marker.remove();
        markers.delete(id);
      }
    }
    for (const shop of shops) {
      const summary = summaries[shop.id] ?? EMPTY_SUMMARY;
      const selected = shop.id === selectedId;
      const icon = pinIcon(
        summary.waitingCount,
        CROWD_COLOR[crowdLevel(summary.waitingCount, shop.isOpen)],
        selected,
        `${shop.name}, ${summary.waitingCount} menunggu`,
      );
      let marker = markers.get(shop.id);
      if (!marker) {
        marker = L.marker([shop.lat, shop.lng], { icon, keyboard: true, title: shop.name }).addTo(map);
        const shopId = shop.id;
        marker.on("click", () => latest.current.onSelect(shopId));
        markers.set(shop.id, marker);
      } else {
        marker.setIcon(icon);
        marker.setLatLng([shop.lat, shop.lng]);
      }
      marker.setZIndexOffset(selected ? 1000 : 0);
    }
  }, [shops, summaries, selectedId, mapVersion]);

  // 3. Titik biru lokasi pengguna.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!userLocation) {
      meRef.current?.remove();
      meRef.current = null;
      return;
    }
    if (meRef.current) {
      meRef.current.setLatLng([userLocation.lat, userLocation.lng]);
    } else {
      meRef.current = L.circleMarker([userLocation.lat, userLocation.lng], {
        radius: 8,
        color: "#fff",
        weight: 3,
        fillColor: "var(--map-me)",
        fillOpacity: 1,
      }).addTo(map);
    }
  }, [userLocation, mapVersion]);

  // 4. Terbang ke barbershop yang dipilih (hanya saat pilihan berubah).
  const selectedShop = shops.find((s) => s.id === selectedId);
  const selectedLat = selectedShop?.lat;
  const selectedLng = selectedShop?.lng;
  useEffect(() => {
    if (selectedLat === undefined || selectedLng === undefined) return;
    pendingFly.current = { lat: selectedLat, lng: selectedLng };
    const id = requestAnimationFrame(() => settle.current());
    return () => cancelAnimationFrame(id);
  }, [selectedId, selectedLat, selectedLng]);

  // 5. Tombol "pusatkan ke lokasiku".
  useEffect(() => {
    if (recenterSignal === 0 || !userLocation) return;
    pendingFly.current = { lat: userLocation.lat, lng: userLocation.lng, zoom: 15 };
    const id = requestAnimationFrame(() => settle.current());
    return () => cancelAnimationFrame(id);
  }, [recenterSignal, userLocation]);

  return <div ref={containerRef} className="h-full w-full" />;
}
