/** 35000 -> "Rp35.000" */
export function formatRupiah(value: number) {
  return `Rp${value.toLocaleString("id-ID")}`;
}

/** "Rp 35.000" / "35000" -> 35000. Hasil NaN kalau tidak ada angka. */
export function parseRupiah(input: string) {
  const digits = input.replace(/\D/g, "");
  return digits ? Number(digits) : Number.NaN;
}

/** Jam dari database ("09:00:00") -> "09:00" untuk <input type="time">. */
export function toTimeInput(value: string | null | undefined) {
  return value ? value.slice(0, 5) : "";
}

/** "09:00:00" -> "09.00" (penulisan jam Indonesia). */
export function formatJam(value: string | null | undefined) {
  return toTimeInput(value).replace(":", ".");
}
