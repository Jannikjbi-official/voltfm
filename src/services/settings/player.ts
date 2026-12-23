import "server-only";
import { cache } from "react";

import { settings } from "@/db/collections";
import { radio } from "@/lib/site";

/**
 * Spielt der Player auf der Seite selbst, oder fuehrt "hoeren" zu
 * lautstation.de? Zwei Schalter, beide muessen an sein:
 *
 * 1. `radio.embedAllowed` (NEXT_PUBLIC_RADIO_EMBED) — ob der Player ueberhaupt
 *    mit ausgeliefert wird. Aus heisst: aus, egal was im Admin steht.
 * 2. `playerEnabled` im Admin (Einstellungen → Player) — zum Abschalten ohne
 *    neues Deployment. Nicht gespeichert heisst: an.
 *
 * Laut.fm untersagt in § 6 Abs. 9 der Nutzungsbedingungen das Einbinden ihrer
 * Streams auf fremden Seiten (docs/AGENTS-VOLTFM.md, Abschnitt 3). Abgeschaltet
 * ist VoltFM auf der sicheren Seite.
 */
async function storedPlayerEnabled(): Promise<boolean | null> {
  try {
    const doc = await settings().findOne({ key: "site" }, { projection: { playerEnabled: 1 } });
    return typeof doc?.playerEnabled === "boolean" ? doc.playerEnabled : null;
  } catch (error) {
    console.error("[settings] Player-Schalter nicht lesbar", error);
    return null;
  }
}

/** Einmal pro Anfrage: Layout und Seite fragen dasselbe. */
export const isPlayerEmbedded = cache(async (): Promise<boolean> => {
  if (!radio.embedAllowed) return false;
  return (await storedPlayerEnabled()) !== false;
});

/** Fuer das Formular im Admin. */
export async function getPlayerSetting(): Promise<{ available: boolean; enabled: boolean }> {
  return { available: radio.embedAllowed, enabled: (await storedPlayerEnabled()) !== false };
}
