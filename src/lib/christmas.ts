import { berlinDate } from "./advent";

/**
 * Die Feiertage auf der Startseite: Heiligabend und die beiden Weihnachtstage
 * (24. bis 26. Dezember, Senderzeit). Davor und danach bleibt die Bühne weg;
 * Lichterkette und Adventskalender haben ihre eigene, längere Zeit.
 */
export type HolidayPhase = "heiligabend" | "feiertage" | "off";

export function getHolidayPhase(now: Date = new Date()): HolidayPhase {
  const { month, day } = berlinDate(now);
  if (month !== 12) return "off";
  if (day === 24) return "heiligabend";
  if (day === 25 || day === 26) return "feiertage";
  return "off";
}

/** Wie lange vorher eine Sendung als „die nächste“ gilt, auf der Bühne und bei den Grüßen. */
export const SHOW_LOOKAHEAD_MS = 36 * 60 * 60 * 1000;
