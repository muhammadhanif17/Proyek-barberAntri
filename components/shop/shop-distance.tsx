"use client";

import { distanceKm, formatDistance } from "@/lib/queue";
import { useUserLocation } from "@/lib/hooks/use-user-location";

/** " · 0,6 km" dari lokasi pengguna (kosong kalau lokasi tidak diizinkan). */
export function ShopDistance({ lat, lng }: { lat: number; lng: number }) {
  const { location } = useUserLocation();
  if (!location) return null;
  return <> · {formatDistance(distanceKm(location, { lat, lng }))}</>;
}
