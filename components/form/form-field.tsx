import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type FormFieldProps = React.ComponentProps<typeof Input> & {
  id: string;
  label: string;
  error?: string;
  /** Elemen kecil di kanan label, mis. tautan "Lupa kata sandi?". */
  labelAction?: React.ReactNode;
  /** Keterangan kecil di bawah kolom (disembunyikan saat ada error). */
  hint?: string;
};

/** Label + kolom isian + pesan error di bawahnya. */
export function FormField({ id, label, error, labelAction, hint, ...inputProps }: FormFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex min-h-5 items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <Input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : hint ? hintId : undefined}
        {...inputProps}
      />
      {error ? (
        <p id={errorId} className="text-[13px] font-semibold text-destructive">
          {error}
        </p>
      ) : (
        hint && (
          <p id={hintId} className="text-[13px] text-muted-foreground">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
