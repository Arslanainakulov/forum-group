/** Normalize supported phone notation to one database/login identifier. */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let digits = trimmed.replace(/[^0-9]/g, "");
  if (digits.length === 11 && digits.startsWith("8")) {
    digits = `7${digits.slice(1)}`;
  }

  if (digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}
