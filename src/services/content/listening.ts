import "server-only";

import { listeningMonths } from "@/db/collections";
import { LISTENING_SEED, type ListeningMonth } from "@/lib/listening-stats";

/**
 * Die Monatswerte für /ueber-uns und /presse, aufsteigend nach Monat.
 * Antwortet die Datenbank nicht, zeigt die Seite den Startbestand statt
 * einer Lücke; ist die Sammlung leer, gibt es nichts zu zeigen.
 */
export async function listListeningMonths(): Promise<ListeningMonth[]> {
  try {
    const rows = await listeningMonths().find({}, { projection: { _id: 0, month: 1, hours: 1, listeners: 1, until: 1 } }).sort({ month: 1 }).toArray();
    // Laufen kann nur der jüngste Monat; ein liegengebliebenes `until` weiter vorn zählt nicht.
    return rows.map((r, i) => ({ month: r.month, hours: r.hours, listeners: r.listeners, until: i === rows.length - 1 ? (r.until ?? null) : null }));
  } catch (error) {
    console.error("[hoererzahlen] nicht lesbar", error);
    return LISTENING_SEED;
  }
}

/** Fürs Admin: mit Kennung, neueste zuerst. */
export async function adminListListeningMonths(): Promise<(ListeningMonth & { id: string })[]> {
  const rows = await listeningMonths().find().sort({ month: -1 }).toArray();
  return rows.map((r) => ({ id: String(r._id), month: r.month, hours: r.hours, listeners: r.listeners, until: r.until ?? null }));
}
