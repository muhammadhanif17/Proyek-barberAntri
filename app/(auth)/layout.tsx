import { Logo } from "@/components/layout/logo";

const highlights = [
  "Temukan barbershop di peta",
  "Pantau antrean dan estimasi waktu live",
  "Pemilik barbershop kelola antrean dari satu dashboard",
];

// Rangka halaman Masuk / Daftar. Panel gelap: atas di HP & tablet, kiri di desktop.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col desktop:flex-row">
      {/* HP: panel merek ringkas */}
      <div className="flex flex-col gap-3.5 bg-ink px-5 pt-5 pb-7 tablet:hidden">
        <Logo tone="dark" />
        <p className="font-heading text-[28px] leading-tight font-bold text-bg">
          Potong rambut tanpa nunggu lama.
        </p>
      </div>

      {/* Tablet & desktop: panel merek lengkap */}
      <div className="hidden flex-col justify-between gap-6 bg-ink px-10 py-9 tablet:flex desktop:basis-1/2 desktop:gap-12 desktop:p-14">
        <Logo tone="dark" textClassName="text-2xl" />
        <div className="flex max-w-[520px] flex-col gap-4">
          <p className="font-heading text-4xl leading-[1.1] font-bold tracking-tight text-bg desktop:text-[50px] desktop:leading-[1.05]">
            Potong rambut tanpa nunggu lama.
          </p>
          <p className="text-[17px] leading-relaxed text-bg/80">
            Lihat antrean barbershop terdekat secara real-time, ambil nomor dari rumah, dan datang
            pas giliranmu.
          </p>
        </div>
        <ul className="hidden flex-col gap-3.5 desktop:flex">
          {highlights.map((text) => (
            <li key={text} className="flex items-center gap-3 text-[15px] text-bg/90">
              <span className="size-2 shrink-0 rounded-full bg-highlight" aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
      </div>

      <main className="flex flex-1 justify-center px-5 pt-6 pb-10 tablet:items-center tablet:px-8 tablet:py-12 desktop:basis-1/2">
        <div className="flex w-full max-w-[440px] flex-col gap-5">{children}</div>
      </main>
    </div>
  );
}
