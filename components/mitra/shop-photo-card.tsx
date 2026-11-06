"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { saveShopPhoto } from "@/lib/actions/toko";
import { createClient } from "@/lib/supabase/client";
import { SectionCard } from "@/components/common/section-card";

const MAX_BYTES = 2 * 1024 * 1024; // batas bucket di Supabase: 2 MB
const MAX_WIDTH = 1600;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

/** Perkecil foto (lebar maks 1600px) dan ubah jadi JPEG supaya ukurannya kecil. */
async function shrinkPhoto(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("gagal"))), "image/jpeg", 0.85),
  );
}

export function ShopPhotoCard({ shopId, photoUrl }: { shopId: string; photoUrl: string | null }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // supaya file yang sama bisa dipilih lagi
    if (!file) return;

    if (!ACCEPTED.includes(file.type)) {
      toast.error("Format foto harus JPG, PNG, atau WebP.");
      return;
    }

    setUploading(true);
    try {
      const photo = await shrinkPhoto(file);
      if (photo.size > MAX_BYTES) {
        toast.error("Foto masih terlalu besar. Coba foto lain (maksimal 2 MB).");
        return;
      }

      const path = `${shopId}/foto-${Date.now()}.jpg`;
      const supabase = createClient();
      const { error } = await supabase.storage
        .from("barbershop-photos")
        .upload(path, photo, { contentType: "image/jpeg", upsert: false });
      if (error) {
        toast.error("Foto belum berhasil diunggah. Coba lagi sebentar lagi.");
        return;
      }

      const result = await saveShopPhoto(path);
      if (!result.ok) toast.error(result.message);
      else toast.success("Foto barbershop diperbarui");
    } catch {
      toast.error("Foto belum bisa diproses. Coba foto lain.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <SectionCard title="Foto barbershop" description="Tampil di daftar dan halaman detail. JPG, PNG, atau WebP.">
      <div className="relative aspect-[16/9] w-full overflow-hidden rounded-card bg-ink-2 tablet:max-w-md">
        {photoUrl ? (
          <Image src={photoUrl} alt="Foto barbershop" fill sizes="(min-width: 700px) 448px, 100vw" className="object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-[13px] font-semibold tracking-wider text-bg/60">
            BELUM ADA FOTO
          </div>
        )}
      </div>
      <input ref={inputRef} type="file" accept={ACCEPTED.join(",")} className="hidden" onChange={handleFile} />
      <Button
        type="button"
        variant="outline"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="self-start border-dashed"
      >
        <ImagePlus aria-hidden="true" />
        {uploading ? "Mengunggah…" : photoUrl ? "Ganti foto" : "Unggah foto barbershop"}
      </Button>
    </SectionCard>
  );
}
