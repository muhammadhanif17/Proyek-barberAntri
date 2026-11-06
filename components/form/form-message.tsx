import { cn } from "cn";

/** Kotak pesan di atas/bawah form: error (merah), sukses (hijau), peringatan (kuning), atau info. */
export function FormMessage({
  tone,
  title,
  children,
}: {
  tone: "error" | "success" | "warning" | "info";
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex flex-col gap-1 rounded-card p-4 text-sm leading-relaxed",
        tone === "error" && "bg-danger-soft text-danger-text",
        tone === "success" && "bg-success-soft text-success-text",
        tone === "warning" && "bg-warning-soft text-warning-text",
        tone === "info" && "border border-primary/20 bg-primary-soft text-ink",
      )}
    >
      {title && <span className="font-bold">{title}</span>}
      <span>{children}</span>
    </div>
  );
}
