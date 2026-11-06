import Link from "next/link";
import { Store } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";
import { Button } from "@/components/ui/button";

export default function BarbershopNotFound() {
  return (
    <EmptyState
      icon={Store}
      title="Barbershop tidak ditemukan"
      description="Mungkin tautannya salah atau barbershop ini sudah tidak terdaftar."
      action={
        <Button asChild>
          <Link href="/peta">Kembali ke peta</Link>
        </Button>
      }
    />
  );
}
