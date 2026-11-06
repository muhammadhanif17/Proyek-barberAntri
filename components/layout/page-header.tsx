import { cn } from "cn";

/** Pembungkus isi halaman: lebar maksimal 1100px dan padding standar. */
export function PageContainer({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mx-auto flex w-full max-w-[1100px] flex-col gap-4 p-4 tablet:gap-5 tablet:p-6 desktop:px-8 desktop:py-7",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Judul halaman (26px di HP, 32px di tablet/desktop) dan subjudul. */
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  /** Tombol di sisi kanan judul, mis. "+ Tambah walk-in". */
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-col gap-0.5">
        <h1 className="text-[26px] leading-tight font-bold tracking-tight tablet:text-[32px]">
          {title}
        </h1>
        {description && <p className="text-sm text-pretty text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}
