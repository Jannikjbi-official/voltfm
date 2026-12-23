/**
 * Hörstunden und Hörer pro Monat aus der laut.fm-Statistik der Station.
 *
 * Gepflegt wird im Admin unter „Hörerzahlen“ (Sammlung `listeningMonths`).
 * laut.fm gibt den Verlauf nur als Diagramm heraus, und die Schnittstelle
 * liefert nur die letzten 15 Tage, deshalb trägt jemand die Monatswerte ein.
 *
 * `LISTENING_SEED` ist der Startbestand (am 23.12.2026 aus dem Diagramm
 * abgelesen, auf 5 bzw. 10 gerundet). Die Migration legt ihn an, und die Seite
 * fällt darauf zurück, wenn die Datenbank nicht antwortet.
 *
 * Mai bis Oktober 2023 lief auf der Station fast nichts: Die Werte liegen dort
 * unter 10 und stehen als 0 bzw. 5.
 */
export interface ListeningMonth {
  /** yyyy-mm */
  month: string;
  /** Hörstunden im Monat */
  hours: number;
  /** Hörer im Monat, wie laut.fm sie zählt */
  listeners: number;
  /** Nur bei einem Monat, der noch läuft: Stand der Zahlen, yyyy-mm-dd. */
  until?: string | null;
}

/** Unter diesem Wert zeigt die Seite „unter 10“ statt einer Zahl. */
export const LISTENING_STATS_FLOOR = 10;

export const LISTENING_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const ROWS: [string, number, number][] = [
  ["2022-03", 150, 10], ["2022-04", 130, 15], ["2022-05", 225, 90], ["2022-06", 1160, 270],
  ["2022-07", 1255, 265], ["2022-08", 1680, 300], ["2022-09", 1400, 400], ["2022-10", 915, 420],
  ["2022-11", 620, 370], ["2022-12", 660, 90],
  ["2023-01", 740, 50], ["2023-02", 670, 40], ["2023-03", 730, 40], ["2023-04", 595, 30],
  ["2023-05", 0, 5], ["2023-06", 0, 5], ["2023-07", 0, 5], ["2023-08", 0, 5],
  ["2023-09", 0, 5], ["2023-10", 0, 5], ["2023-11", 50, 10], ["2023-12", 585, 90],
  ["2024-01", 770, 90], ["2024-02", 705, 90], ["2024-03", 820, 185], ["2024-04", 775, 125],
  ["2024-05", 800, 150], ["2024-06", 770, 200], ["2024-07", 765, 110], ["2024-08", 745, 75],
  ["2024-09", 730, 85], ["2024-10", 830, 90], ["2024-11", 755, 105], ["2024-12", 750, 95],
  ["2025-01", 485, 85], ["2025-02", 680, 115], ["2025-03", 755, 115], ["2025-04", 735, 125],
  ["2025-05", 760, 120], ["2025-06", 730, 80], ["2025-07", 790, 100], ["2025-08", 890, 180],
  ["2025-09", 800, 130], ["2025-10", 845, 165], ["2025-11", 805, 175], ["2025-12", 850, 215],
  ["2026-01", 855, 210], ["2026-02", 740, 155], ["2026-03", 800, 130], ["2026-04", 745, 110],
  ["2026-05", 1320, 720], ["2026-06", 1430, 800], ["2026-07", 1530, 850], ["2026-08", 1575, 880],
  ["2026-09", 1460, 930], ["2026-10", 1760, 1010], ["2026-11", 2390, 1550], ["2026-12", 3025, 1340],
];

export const LISTENING_SEED: ListeningMonth[] = ROWS.map(([month, hours, listeners]) => ({
  month,
  hours,
  listeners,
  until: month === "2026-12" ? "2026-12-23" : null,
}));

const MONTH_NAMES = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MONTH_SHORT = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

/** Läuft der Monat noch? Dann ist `until` gesetzt. */
export function isRunning(row: Pick<ListeningMonth, "until">): boolean {
  return Boolean(row.until);
}

/** „Dezember 2026“; mit `until` und ohne `running: false` „Dezember 2026 (bis 23.12.)“. */
export function monthLabel(
  row: Pick<ListeningMonth, "month"> & Partial<Pick<ListeningMonth, "until">>,
  options: { short?: boolean; running?: boolean } = {},
): string {
  const [year, m] = row.month.split("-").map(Number);
  const base = `${(options.short ? MONTH_SHORT : MONTH_NAMES)[m - 1]} ${year}`;
  if (options.running === false || !row.until) return base;
  const [, um, ud] = row.until.split("-").map(Number);
  return `${base} (bis ${ud}.${um}.)`;
}

/** „23.12.2026“: der jüngste Stand, sonst das Ende des letzten Monats. */
export function statsAsOf(months: ListeningMonth[]): string {
  const last = months.at(-1);
  if (!last) return "";
  if (last.until) {
    const [y, m, d] = last.until.split("-").map(Number);
    return `${d}.${m}.${y}`;
  }
  const [y, m] = last.month.split("-").map(Number);
  return `${new Date(Date.UTC(y, m, 0)).getUTCDate()}.${m}.${y}`;
}

const number = new Intl.NumberFormat("de-DE");

/** 3025 → „3.025“, unter der Grenze „unter 10“. */
export function formatStat(value: number): string {
  return value < LISTENING_STATS_FLOOR ? `unter ${LISTENING_STATS_FLOOR}` : number.format(value);
}

/** Auf Tausender abgerundet: 47.612 → „über 47.000“. */
export function formatRoughTotal(value: number): string {
  return value < 1000 ? number.format(value) : `über ${number.format(Math.floor(value / 1000) * 1000)}`;
}

export interface ListeningSummary {
  totalHours: number;
  first: ListeningMonth;
  recordHours: ListeningMonth;
  recordListeners: ListeningMonth;
  hoursThisYear: number;
  hoursLastYear: number;
  year: number;
}

/** Eckdaten; `null`, wenn noch nichts eingetragen ist. Erwartet aufsteigend sortierte Monate. */
export function summarizeListening(months: ListeningMonth[]): ListeningSummary | null {
  if (months.length === 0) return null;
  /* Das Jahr für Kachel und Vergleich: das laufende, sobald es ein halbes Jahr
     Werte hat. Davor wäre „Hörstunden 2027“ im Januar eine halbe Aussage. */
  const latest = Number(months[months.length - 1].month.slice(0, 4));
  const inLatest = months.filter((m) => m.month.startsWith(`${latest}-`)).length;
  const year = inLatest >= 6 || months.length === inLatest ? latest : latest - 1;
  const sumYear = (y: number) => months.filter((m) => m.month.startsWith(`${y}-`)).reduce((s, m) => s + m.hours, 0);
  return {
    totalHours: months.reduce((s, m) => s + m.hours, 0),
    first: months[0],
    recordHours: months.reduce((best, m) => (m.hours > best.hours ? m : best)),
    recordListeners: months.reduce((best, m) => (m.listeners > best.listeners ? m : best)),
    hoursThisYear: sumYear(year),
    hoursLastYear: sumYear(year - 1),
    year,
  };
}
