import Link from "next/link";
import { LogIn, LogOut } from "lucide-react";

import { signOut } from "@/lib/actions/auth";

const itemClass =
  "flex min-h-11 w-full items-center justify-center gap-2.5 rounded-input px-3 text-sm font-semibold text-bg/80 transition-colors hover:bg-ink-2/60 hover:text-bg desktop:justify-start";

/** Tombol Keluar di bagian bawah sidebar/rail. */
export function SidebarSignOut() {
  return (
    <form action={signOut}>
      <button type="submit" aria-label="Keluar" className={itemClass}>
        <LogOut className="size-5" aria-hidden="true" />
        <span className="hidden desktop:inline">Keluar</span>
      </button>
    </form>
  );
}

/** Tombol Masuk di bagian bawah sidebar/rail, untuk tamu. */
export function SidebarSignIn() {
  return (
    <Link href="/masuk" aria-label="Masuk" className={itemClass}>
      <LogIn className="size-5" aria-hidden="true" />
      <span className="hidden desktop:inline">Masuk</span>
    </Link>
  );
}

/** Tempat kosong seukuran tombol, ditampilkan sebentar saat data akun dimuat. */
export function SidebarFooterPlaceholder() {
  return <div className="min-h-11" aria-hidden="true" />;
}
