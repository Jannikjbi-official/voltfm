import { LISTENING_MONTH_PATTERN } from "./listening-stats";

const MONTHS = ["jan", "feb", "mär", "apr", "mai", "jun", "jul", "aug", "sep", "okt", "nov", "dez"];

/**
 * Monatsangabe aus dem Admin in yyyy-mm: „2027-01“, „01/2027“, „1.2027“ oder
 * „Januar 2027“. Alles andere: null.
 */
export function normalizeMonthInput(value: string): string | null {
  const input = value.trim().toLowerCase().replace("maerz", "märz");
  if (LISTENING_MONTH_PATTERN.test(input)) return input;

  const numeric = /^(\d{1,2})\s*[./-]\s*(\d{4})$/.exec(input);
  if (numeric) {
    const month = Number(numeric[1]);
    return month >= 1 && month <= 12 ? `${numeric[2]}-${String(month).padStart(2, "0")}` : null;
  }

  const named = /^([a-zä]+)\.?\s+(\d{4})$/.exec(input);
  if (named) {
    const index = MONTHS.findIndex((m) => named[1].startsWith(m));
    return index >= 0 ? `${named[2]}-${String(index + 1).padStart(2, "0")}` : null;
  }
  return null;
}

/** Tag aus dem Datumsfeld in yyyy-mm-dd; „23.12.2026“ geht auch. Ungültig: null. */
export function normalizeDayInput(value: string): string | null {
  const input = value.trim();
  const german = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(input);
  const iso = german ? `${german[3]}-${german[2].padStart(2, "0")}-${german[1].padStart(2, "0")}` : input;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d ? iso : null;
}
