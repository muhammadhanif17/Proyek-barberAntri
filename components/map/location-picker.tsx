"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Check, LocateFixed } from "lucide-react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import type { LatLng } from "@/lib/geo";

// Peta dimuat hanya di browser (ssr: false) karena Leaflet butuh `window`.
const LocationPickerMap = dynamic(() => import("./location-picker-map"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
      Memuat peta…
    </div>
  ),
});

type LocationPickerProps = {
  value: LatLng | null;
  onChange: (value: LatLng) => void;
  error?: string;
  /** id untuk pesan error (aria-describedby). */
  id?: string;
};

export function LocationPicker({ value, onChange, error, id = "lokasi" }: LocationPickerProps) {
  const [locating, setLocating] = useState(false);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);

  function useCurrentLocation() {
    if (!("geolocation" in navigator)) {
      setGeoMessage("Browser ini tidak mendukung lokasi. Ketuk peta untuk menaruh pin.");
      return;
    }
    setLocating(true);
    setGeoMessage(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        onChange({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      (geoError) => {
        setLocating(false);
        setGeoMessage(
          geoError.code === geoError.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Ketuk peta untuk menaruh pin secara manual."
            : "Lokasi belum ditemukan. Coba lagi, atau ketuk peta untuk menaruh pin.",
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-1.5">
      <span id={`${id}-label`} className="text-sm font-semibold">
        Pin lokasi di peta
      </span>
      <div
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={error ? errorId : `${id}-hint`}
        className={cn(
          // `isolate` menjaga lapisan peta tidak menutupi dialog/menu.
          "relative isolate h-56 overflow-hidden rounded-button border bg-bg",
          error ? "border-2 border-destructive" : "border-border",
        )}
      >
        <LocationPickerMap value={value} onChange={onChange} />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={useCurrentLocation}
          disabled={locating}
          className="absolute top-2.5 right-2.5 z-[1000] shadow-md"
        >
          {value && !locating ? <Check aria-hidden="true" /> : <LocateFixed aria-hidden="true" />}
          {locating ? "Mencari lokasi…" : value ? "Lokasi tersimpan" : "Gunakan lokasi saat ini"}
        </Button>
      </div>
      <p id={`${id}-hint`} className="text-[13px] text-muted-foreground">
        {value
          ? "Geser pin atau ketuk peta kalau posisinya kurang pas."
          : "Ketuk peta di posisi barbershop-mu, atau pakai lokasi saat ini."}
      </p>
      {geoMessage && <p className="text-[13px] font-semibold text-warning-text">{geoMessage}</p>}
      {error && (
        <p id={errorId} className="text-[13px] font-semibold text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
