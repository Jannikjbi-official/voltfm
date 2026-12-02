"use server";

import {
  assignAdventDoors,
  getAdventState,
  isAdventSeed,
  type AdventDoorContent,
} from "@/lib/advent";
import { listAdventItems } from "@/services/content/advent";

/**
 * Die Inhalte der offenen Tueren fuer genau diesen Besucher (seine
 * Zufallskennung aus dem Browser). Hinter Tueren, die noch zu sind, verlaesst
 * nichts den Server. Die Kennung wird nicht gespeichert.
 */
export async function openAdventDoors(seed: string): Promise<AdventDoorContent[]> {
  if (!isAdventSeed(seed)) return [];
  const state = getAdventState();
  if (state.openUpTo < 1) return [];

  const assigned = assignAdventDoors(await listAdventItems(), seed, state.year);
  const doors: AdventDoorContent[] = [];
  for (let day = 1; day <= state.openUpTo; day++) {
    const item = assigned.get(day);
    if (!item) continue;
    doors.push({
      day,
      title: item.title,
      text: item.text,
      ...(item.href ? { href: item.href, linkLabel: item.linkLabel || "Ansehen" } : {}),
    });
  }
  return doors;
}
