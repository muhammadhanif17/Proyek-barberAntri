import { Scissors } from "lucide-react";
import { cn } from "cn";

type LogoProps = {
  /** "dark" = di atas latar gelap (sidebar), "light" = di atas latar putih. */
  tone: "dark" | "light";
  /** Kelas tambahan untuk tulisan "BarberAntri" (mis. untuk menyembunyikannya di tablet). */
  textClassName?: string;
  className?: string;
};

export function Logo({ tone, textClassName, className }: LogoProps) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <Scissors
        className={cn("size-[26px] shrink-0", tone === "dark" ? "text-highlight" : "text-primary")}
        aria-hidden="true"
      />
      <span
        className={cn(
          "font-heading text-xl font-bold",
          tone === "dark" ? "text-bg" : "text-ink",
          textClassName,
        )}
      >
        BarberAntri
      </span>
    </span>
  );
}
