import "server-only";
import { adventDoors } from "@/db/collections";
import { DEFAULT_ADVENT_DOORS, type AdventDoorContent } from "@/lib/advent";

/**
 * Inhalte der Tueren bis einschliesslich `openUpTo`. Was dahinter liegt,
 * verlaesst den Server nicht — sonst stuende Tuer 24 schon am 1. Dezember im
 * Quelltext der Seite.
 *
 * Fehlt eine Tuer in der Datenbank (Migration noch nicht gelaufen, Tuer im
 * Admin geloescht), springt der Startbestand ein.
 */
export async function listOpenAdventDoors(openUpTo: number): Promise<AdventDoorContent[]> {
  if (openUpTo < 1) return [];

  let stored: AdventDoorContent[] = [];
  try {
    stored = await adventDoors()
      .find({ day: { $lte: openUpTo } }, { projection: { _id: 0, day: 1, title: 1, text: 1, href: 1, linkLabel: 1 } })
      .toArray();
  } catch (error) {
    console.error("[advent] nicht lesbar", error);
  }

  const byDay = new Map(DEFAULT_ADVENT_DOORS.map((door) => [door.day, door]));
  for (const door of stored) byDay.set(door.day, door);

  return [...byDay.values()]
    .filter((door) => door.day <= openUpTo)
    .map(({ day, title, text, href, linkLabel }) => ({
      day,
      title,
      text,
      ...(href ? { href, linkLabel: linkLabel || "Ansehen" } : {}),
    }))
    .sort((a, b) => a.day - b.day);
}
