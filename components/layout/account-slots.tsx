import { redirect } from "next/navigation";

import { getCurrentUser, initialsOf } from "@/lib/auth/session";
import { getActiveTicket, getOwnerShop, shopStatusText } from "@/lib/data/shell";
import { SessionWatcher } from "./session-watcher";
import { ActiveTicketCard, ShopInfoCard } from "./sidebar-card";
import { SidebarSignIn, SidebarSignOut } from "./sidebar-footer";
import { CustomerAvatarLink, GuestSignInButton, MitraTopBar } from "./top-bar";

// Bagian rangka halaman yang bergantung pada akun yang sedang masuk.
// Semuanya membaca cookie, jadi di layout dibungkus <Suspense>.

// ---------- Pelanggan (dan tamu) ----------

export async function CustomerTopBarAccount() {
  const user = await getCurrentUser();
  if (!user) return <GuestSignInButton />;
  return <CustomerAvatarLink initials={initialsOf(user.name)} name={user.name} />;
}

export async function CustomerSidebarCard() {
  const ticket = await getActiveTicket();
  if (!ticket) return null;
  return (
    <ActiveTicketCard
      ticketNo={ticket.ticketNo}
      shopName={ticket.shopName}
      peopleAhead={ticket.peopleAhead}
      called={ticket.called}
    />
  );
}

export async function CustomerSidebarFooter() {
  const user = await getCurrentUser();
  return (
    <>
      {user ? <SidebarSignOut /> : <SidebarSignIn />}
      <SessionWatcher userId={user?.id ?? null} />
    </>
  );
}

// ---------- Mitra ----------

/** Pengecekan peran yang sebenarnya (dari tabel profiles), bukan dari token. */
async function requireOwner() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk?next=%2Fmitra%2Fantrean");
  if (user.role !== "owner") redirect("/peta");
  return user;
}

export async function MitraTopBarAccount() {
  await requireOwner();
  const shop = await getOwnerShop();
  return <MitraTopBar shopName={shop?.name ?? "Barbershop-mu"} statusText={shopStatusText(shop)} />;
}

export async function MitraSidebarCard() {
  const user = await requireOwner();
  const shop = await getOwnerShop();
  return (
    <>
      <ShopInfoCard shopName={shop?.name ?? "Barbershop-mu"} statusText={shopStatusText(shop)} />
      <SessionWatcher userId={user.id} />
    </>
  );
}
