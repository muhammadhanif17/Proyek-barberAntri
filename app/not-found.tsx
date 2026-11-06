import Link from "next/link";
import { Compass } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <div className="w-full max-w-md">
        <EmptyState
          icon={Compass}
          title="Halaman tidak ditemukan"
          description="Alamat yang kamu buka tidak ada. Yuk kembali ke beranda."
          action={
            <Button asChild>
              <Link href="/">Ke beranda</Link>
            </Button>
          }
        />
      </div>
    </main>
  );
}
