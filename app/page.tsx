import { redirect } from "next/navigation";

// Beranda diarahkan oleh proxy.ts sesuai peran (pelanggan -> /peta,
// mitra -> /mitra/antrean, tamu -> /masuk). Ini hanya cadangan.
export default function Home() {
  redirect("/masuk");
}
