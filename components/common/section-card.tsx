import { cn } from "cn";

/** Kartu putih bersudut 20px dengan judul, dipakai di halaman mitra. */
export function SectionCard({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <section
      className={cn("flex flex-col gap-4 rounded-card-lg border border-border bg-surface p-4 tablet:p-5", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[19px] leading-tight font-bold">{title}</h2>
          {description && <p className="text-sm text-pretty text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Kerangka abu-abu saat isi halaman mitra masih dimuat. */
export function SectionSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-4 rounded-card-lg border border-border bg-surface p-4 tablet:p-5" aria-hidden="true">
      <div className="h-6 w-40 animate-pulse rounded-input bg-border/70" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-12 animate-pulse rounded-input bg-border/40" />
      ))}
    </div>
  );
}
