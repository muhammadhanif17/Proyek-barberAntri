// Aturan akses halaman (dipakai proxy.ts dan setelah masuk).
// Ini pengecekan "cepat" untuk mengarahkan pengguna. Keamanan data tetap
// dijaga RLS di database dan pengecekan peran di layout mitra.

export type Role = "customer" | "owner";

/** Halaman Masuk/Daftar: tidak perlu dibuka lagi kalau sudah masuk. */
const AUTH_PAGES = ["/masuk", "/daftar", "/daftar-mitra", "/lupa-sandi"];

/** Halaman pelanggan yang boleh dilihat tamu. */
const CUSTOMER_PUBLIC = ["/peta", "/barbershop"];

/** Halaman pelanggan yang wajib masuk. */
const CUSTOMER_PRIVATE = ["/antrean", "/riwayat", "/profil"];

function startsWithAny(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isTakeTicketPage(pathname: string) {
  return /^\/barbershop\/[^/]+\/ambil\/?$/.test(pathname);
}

export function homePathFor(role: Role) {
  return role === "owner" ? "/mitra/antrean" : "/peta";
}

function loginPath(pathname: string) {
  return `/masuk?next=${encodeURIComponent(pathname)}`;
}

/**
 * Ke mana pengguna harus dialihkan saat membuka `pathname`.
 * `role` = null berarti tamu (belum masuk). Hasil null = boleh dibuka.
 */
export function routeRedirect(pathname: string, role: Role | null): string | null {
  if (pathname === "/") return role ? homePathFor(role) : "/masuk";

  if (startsWithAny(pathname, AUTH_PAGES)) return role ? homePathFor(role) : null;

  // Semua halaman mitra wajib masuk sebagai mitra.
  if (startsWithAny(pathname, ["/mitra"])) {
    if (!role) return loginPath(pathname);
    return role === "owner" ? null : homePathFor(role);
  }

  // Ambil antrean dan halaman pribadi pelanggan wajib masuk.
  if (startsWithAny(pathname, CUSTOMER_PRIVATE) || isTakeTicketPage(pathname)) {
    if (!role) return loginPath(pathname);
    return role === "customer" ? null : homePathFor(role);
  }

  // Peta dan detail barbershop: boleh untuk tamu dan pelanggan.
  // Mitra diarahkan ke dashboard-nya supaya tidak tercampur.
  if (startsWithAny(pathname, CUSTOMER_PUBLIC)) {
    return role === "owner" ? homePathFor(role) : null;
  }

  return null;
}

/** Tujuan setelah masuk: halaman `next` kalau boleh untuk peran ini, selain itu halaman awal. */
export function pathAfterLogin(next: string | null | undefined, role: Role) {
  const isInternal = !!next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\");
  if (isInternal) {
    const pathname = next.split(/[?#]/)[0];
    if (routeRedirect(pathname, role) === null) return next;
  }
  return homePathFor(role);
}
