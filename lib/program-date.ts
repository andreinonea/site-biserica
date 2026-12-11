// Formatare dată pentru programul liturgic — sigură pe client (fără "server-only").
// Datele sunt stocate în format ISO („2026-01-24”); afișarea rămâne în română.

const RO_MONTHS = [
  "ianuarie",
  "februarie",
  "martie",
  "aprilie",
  "mai",
  "iunie",
  "iulie",
  "august",
  "septembrie",
  "octombrie",
  "noiembrie",
  "decembrie",
] as const;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * „2026-01-24” → „24 ianuarie”.
 * Orice valoare care nu e ISO `YYYY-MM-DD` este returnată neschimbată,
 * pentru compatibilitate cu datele vechi scrise ca text liber.
 */
export function formatProgramDate(value: string | null | undefined): string {
  if (typeof value !== "string") return "";
  const match = ISO_DATE.exec(value.trim());
  if (!match) return value;
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return value;
  return `${day} ${RO_MONTHS[month - 1]}`;
}
