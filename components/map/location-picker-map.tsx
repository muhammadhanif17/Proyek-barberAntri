"use client";

// Peta untuk menaruh pin lokasi barbershop (ketuk peta atau geser pin).
// Hanya dimuat di browser (lihat location-picker.tsx).

import { useEffect, useRef } from "react";
import L from "leaflet";

import { DEFAULT_CENTER, type LatLng } from "@/lib/geo";
import { createBaseMap, mapIsVisible, watchMapSize } from "./leaflet-base";

// Pin oranye bata (warna primary). Pakai SVG, bukan gambar bawaan Leaflet.
const pinIcon = L.divIcon({
  className: "",
  iconSize: [36, 44],
  iconAnchor: [18, 42],
  html: `<svg width="36" height="44" viewBox="0 0 36 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M18 42s14-12.6 14-24A14 14 0 0 0 4 18c0 11.4 14 24 14 24z" fill="var(--primary)" stroke="#fff" stroke-width="3"/>
    <circle cx="18" cy="18" r="5" fill="#fff"/>
  </svg>`,
});

type Props = {
  value: LatLng | null;
  onChange: (value: LatLng) => void;
};

export default function LocationPickerMap({ value, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  });

  /** Taruh/geser pin sesuai nilai sekarang, dan arahkan peta ke sana. */
  const showValue = useRef((fly: boolean) => {
    const map = mapRef.current;
    const current = latest.current.value;
    if (!map || !current) return;
    if (markerRef.current) {
      markerRef.current.setLatLng([current.lat, current.lng]);
    } else {
      const marker = L.marker([current.lat, current.lng], { icon: pinIcon, draggable: true }).addTo(map);
      marker.on("dragend", () => {
        const { lat, lng } = marker.getLatLng();
        latest.current.onChange({ lat, lng });
      });
      markerRef.current = marker;
    }
    if (fly && mapIsVisible(map)) {
      map.flyTo([current.lat, current.lng], Math.max(map.getZoom(), 16), { duration: 0.6 });
    }
  });

  // Buat peta saat tampil, bongkar saat disembunyikan/ditinggalkan.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const start = latest.current.value ?? DEFAULT_CENTER;
    const map = createBaseMap(container, {
      center: start,
      zoom: latest.current.value ? 16 : 14,
      scrollWheelZoom: false,
    });
    mapRef.current = map;
    map.on("click", (event: L.LeafletMouseEvent) => {
      latest.current.onChange({ lat: event.latlng.lat, lng: event.latlng.lng });
    });
    showValue.current(false);
    const stopWatching = watchMapSize(map, () => mapIsVisible(map));
    return () => {
      stopWatching();
      markerRef.current = null;
      mapRef.current = null;
      map.remove();
    };
  }, []);

  // Nilai berubah (ketuk peta, geser pin, atau "Gunakan lokasi saat ini").
  useEffect(() => {
    showValue.current(true);
  }, [value]);

  return <div ref={containerRef} className="h-full w-full" />;
}
