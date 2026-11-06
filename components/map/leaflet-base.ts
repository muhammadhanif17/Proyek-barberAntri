"use client";

// Dasar peta Leaflet + OpenStreetMap yang aman untuk Next 16 / React 19.
//
// Peta dibuat DAN dibongkar di useEffect yang sama. Ini penting karena Next 16
// menyimpan halaman yang ditinggalkan dalam keadaan tersembunyi lalu
// menampilkannya lagi: effect dibersihkan saat disembunyikan dan dijalankan
// ulang saat ditampilkan. Dengan pola ini, setiap kali tampil kita membuat peta
// baru di wadah yang sudah bersih (map.remove() menghapus penanda wadah).

import "leaflet/dist/leaflet.css";

import L from "leaflet";

import type { LatLng } from "@/lib/geo";

export function createBaseMap(
  container: HTMLElement,
  { center, zoom, scrollWheelZoom }: { center: LatLng; zoom: number; scrollWheelZoom: boolean },
) {
  const map = L.map(container, { scrollWheelZoom }).setView([center.lat, center.lng], zoom);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  return map;
}

/** true kalau wadah peta sedang terlihat (ukuran > 0). Leaflet error kalau digerakkan saat 0. */
export function mapIsVisible(map: L.Map) {
  map.invalidateSize();
  const size = map.getSize();
  return size.x > 0 && size.y > 0;
}

/** Jalankan `onResize` setiap ukuran wadah peta berubah (mis. tersembunyi -> terlihat). */
export function watchMapSize(map: L.Map, onResize: () => void) {
  const observer = new ResizeObserver(() => onResize());
  observer.observe(map.getContainer());
  return () => observer.disconnect();
}
