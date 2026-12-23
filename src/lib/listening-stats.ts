/**
 * Hörstunden und Hörer pro Monat, aus der laut.fm-Statistik der Station
 * jannikjbi (Diagramm im Stationsadmin). Die Werte sind dort abgelesen und
 * auf 5 bzw. 10 gerundet; laut.fm gibt den Verlauf nicht als Zahlen heraus,
 * und die Schnittstelle liefert nur die letzten 15 Tage.
 *
 * Pflege: einmal im Monat eine Zeile ergänzen und `LISTENING_STATS_AS_OF`
 * nachziehen. Ein Monat, der am Stichtag noch läuft, gilt als „bis …“.
 *
 * Mai bis Oktober 2023 lief auf der Station fast nichts: Die Werte liegen dort
 * unter 10 und stehen hier als 0 bzw. 5.
 */
export interface ListeningMonth {
  /** yyyy-mm */
  month: string;
  /** Hörstunden im Monat */
  hours: number;
  /** Hörer im Monat, wie laut.fm sie zählt */
  listeners: number;
}

/** Stand der Zahlen (Senderzeit, yyyy-mm-dd). */
export const LISTENING_STATS_AS_OF = "2026-12-23";

/** Unter diesem Wert zeigt die Seite „unter 10“ statt einer Zahl. */
export const LISTENING_STATS_FLOOR = 10;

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

export const LISTENING_MONTHS: ListeningMonth[] = ROWS.map(([month, hours, listeners]) => ({ month, hours, listeners }));

const MONTH_NAMES = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MONTH_SHORT = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

/** „Dezember 2026“, beim laufenden Monat „Dezember 2026 (bis 23.12.)“. */
export function monthLabel(month: string, options: { short?: boolean; running?: boolean } = {}): string {
  const [year, m] = month.split("-").map(Number);
  const name = (options.short ? MONTH_SHORT : MONTH_NAMES)[m - 1];
  const base = `${name} ${year}`;
  if (options.running === false || !isRunning(month)) return base;
  const [, , day] = LISTENING_STATS_AS_OF.split("-").map(Number);
  return `${base} (bis ${day}.${m}.)`;
}

/** Läuft der Monat am Stichtag noch? */
export function isRunning(month: string): boolean {
  return LISTENING_STATS_AS_OF.startsWith(month) && !isLastDayOfMonth(LISTENING_STATS_AS_OF);
}

function isLastDayOfMonth(date: string): boolean {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate() === d;
}

const number = new Intl.NumberFormat("de-DE");

/** 3025 → „3.025“, unter der Grenze „unter 10“. */
export function formatStat(value: number): string {
  return value < LISTENING_STATS_FLOOR ? `unter ${LISTENING_STATS_FLOOR}` : number.format(value);
}

/** Auf Tausender abgerundet: 47.612 → „über 47.000“. */
export function formatRoughTotal(value: number): string {
  return `über ${number.format(Math.floor(value / 1000) * 1000)}`;
}

export interface ListeningSummary {
  totalHours: number;
  firstMonth: string;
  recordHours: ListeningMonth;
  recordListeners: ListeningMonth;
  hoursThisYear: number;
  hoursLastYear: number;
  year: number;
}

export function summarizeListening(months: ListeningMonth[] = LISTENING_MONTHS): ListeningSummary {
  const year = Number(LISTENING_STATS_AS_OF.slice(0, 4));
  const sumYear = (y: number) => months.filter((m) => m.month.startsWith(`${y}-`)).reduce((s, m) => s + m.hours, 0);
  return {
    totalHours: months.reduce((s, m) => s + m.hours, 0),
    firstMonth: months[0].month,
    recordHours: months.reduce((best, m) => (m.hours > best.hours ? m : best)),
    recordListeners: months.reduce((best, m) => (m.listeners > best.listeners ? m : best)),
    hoursThisYear: sumYear(year),
    hoursLastYear: sumYear(year - 1),
    year,
  };
}
