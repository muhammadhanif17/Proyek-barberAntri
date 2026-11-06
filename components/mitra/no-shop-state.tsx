import { Store } from "lucide-react";

import { EmptyState } from "@/components/common/empty-state";

export function NoShopState() {
  return (
    <EmptyState
      icon={Store}
      title="Belum ada barbershop di akun ini"
      description="Barbershop dibuat saat pendaftaran mitra. Akun ini belum terhubung ke barbershop mana pun."
    />
  );
}
