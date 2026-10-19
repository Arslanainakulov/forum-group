/** Normalize supported phone notation to one database/login identifier. */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let digits = trimmed.replace(/[^0-9]/g, "");
  // Kazakhstan users commonly enter the national mobile number without the
  // country code (for example 7011234567). Store and send it as E.164.
  if (digits.length === 10) {
    digits = `7${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("8")) {
    digits = `7${digits.slice(1)}`;
  }

  if (digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}
