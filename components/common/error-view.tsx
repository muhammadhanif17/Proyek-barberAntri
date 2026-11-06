"use client";

import { useEffect } from "react";
import { TriangleAlert } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

/** Tampilan saat bagian halaman error (dipakai file error.tsx). */
export function ErrorView({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-[1100px] p-4 tablet:p-6 desktop:px-8 desktop:py-7">
      <EmptyState
        icon={TriangleAlert}
        title="Waduh, ada yang tidak beres"
        description="Halaman ini gagal dimuat. Coba lagi, atau kembali sebentar lagi."
        action={<Button onClick={reset}>Coba lagi</Button>}
      />
    </div>
  );
}
