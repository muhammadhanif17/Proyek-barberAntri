"use client";

import { useCallback, useEffect, useState } from "react";

import type { LatLng } from "@/lib/geo";

type Status = "idle" | "locating" | "found" | "denied" | "unavailable";

/** Lokasi pengguna dari browser. Diminta sekali saat halaman dibuka. */
export function useUserLocation({ auto = true } = {}) {
  const [location, setLocation] = useState<LatLng | null>(null);
  const [status, setStatus] = useState<Status>("idle");

  const locate = useCallback(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setStatus("unavailable");
      return;
    }
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
        setStatus("found");
      },
      (error) => setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }, []);

  useEffect(() => {
    if (!auto) return;
    const id = setTimeout(locate, 0);
    return () => clearTimeout(id);
  }, [auto, locate]);

  return { location, status, locate };
}
