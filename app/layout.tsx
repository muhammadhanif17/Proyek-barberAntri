import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Font di-host sendiri oleh Next.js (tidak memanggil Google saat halaman dibuka).
// Variabel CSS-nya dipakai di app/globals.css: font-sans = Inter, font-heading = Space Grotesk.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "BarberAntri",
    template: "%s · BarberAntri",
  },
  description:
    "Lihat antrean barbershop terdekat secara real-time, ambil nomor dari rumah, dan datang pas giliranmu.",
};

export const viewport: Viewport = {
  themeColor: "#17191F",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
