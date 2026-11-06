import { cn } from "cn";

import { CROWD_BADGE, CROWD_LABEL, type CrowdLevel } from "@/lib/queue";

/** Badge Sepi / Sedang / Ramai / Tutup. */
export function StatusBadge({ level, className }: { level: CrowdLevel; className?: string }) {
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
        CROWD_BADGE[level],
        className,
      )}
    >
      {CROWD_LABEL[level]}
    </span>
  );
}
