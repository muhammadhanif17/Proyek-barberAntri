import { cn } from "cn";

type RadioCardProps = {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  description?: string;
  /** Teks di kanan, mis. harga. */
  aside?: React.ReactNode;
  disabled?: boolean;
};

/** Pilihan berbentuk kartu (radio). Kartu terpilih bergaris oranye bata. */
export function RadioCard({ name, value, checked, onChange, title, description, aside, disabled }: RadioCardProps) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-center justify-between gap-3 rounded-card border-2 bg-surface p-3.5 transition-colors",
        "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        checked ? "border-primary bg-primary-soft" : "border-border hover:border-input",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="sr-only"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-semibold text-ink">{title}</span>
        {description && <span className="text-[13px] text-muted-foreground">{description}</span>}
      </span>
      {aside && <span className="shrink-0 text-sm font-bold text-ink">{aside}</span>}
    </label>
  );
}
