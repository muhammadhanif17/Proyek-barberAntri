import Link from "next/link";

import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/actions/auth";
import { Logo } from "./logo";

// Bar putih di bagian atas layar HP (< 700px).

/** Top bar pelanggan. `account` = avatar (sudah masuk) atau tombol Masuk (tamu). */
export function CustomerTopBar({ account }: { account: React.ReactNode }) {
  return (
    <div className="flex min-h-16 items-center justify-between border-b border-border bg-surface px-4 py-2.5">
      <Link href="/" aria-label="BarberAntri, ke beranda">
        <Logo tone="light" />
      </Link>
      {account}
    </div>
  );
}

export function CustomerAvatarLink({ initials, name }: { initials: string; name: string }) {
  return (
    <Link
      href="/profil"
      aria-label={`Profil ${name}`}
      className="flex size-11 items-center justify-center rounded-full bg-border text-sm font-bold text-ink"
    >
      {initials}
    </Link>
  );
}

export function GuestSignInButton() {
  return (
    <Button asChild variant="outline" size="sm">
      <Link href="/masuk">Masuk</Link>
    </Button>
  );
}

/** Lingkaran kosong seukuran avatar, saat data akun masih dimuat. */
export function AvatarPlaceholder() {
  return <span className="size-11 rounded-full bg-border/60" aria-hidden="true" />;
}

export function MitraTopBar({ shopName, statusText }: { shopName: string; statusText: string }) {
  return (
    <div className="flex min-h-16 items-center justify-between gap-3 border-b border-border bg-surface px-4 py-2.5">
      <div className="flex min-w-0 flex-col">
        <span className="truncate font-heading text-lg font-bold">{shopName}</span>
        <span className="truncate text-xs text-muted-foreground">{statusText}</span>
      </div>
      <form action={signOut} className="shrink-0">
        <Button type="submit" variant="outline" size="sm">
          Keluar
        </Button>
      </form>
    </div>
  );
}
