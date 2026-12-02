import "server-only";
import { adventItems } from "@/db/collections";
import { DEFAULT_ADVENT_ITEMS, type AdventItem } from "@/lib/advent";

/**
 * Der Topf des Kalenders. Ist die Sammlung leer (Migration noch nicht
 * gelaufen), springt der Startbestand ein — der Kalender ist nie leer.
 */
export async function listAdventItems(): Promise<AdventItem[]> {
  try {
    const stored = await adventItems()
      .find({}, { projection: { _id: 0, title: 1, text: 1, href: 1, linkLabel: 1, day: 1 } })
      .toArray();
    if (stored.length > 0) return stored;
  } catch (error) {
    console.error("[advent] nicht lesbar", error);
  }
  return DEFAULT_ADVENT_ITEMS;
}
