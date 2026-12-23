import "server-only";

import type { ObjectId } from "mongodb";

import { greetings } from "@/db/collections";
import { isProductionDeploy } from "@/lib/deploy";
import { site } from "@/lib/site";
import type { Greeting } from "@/types/content";

/**
 * Freigegebene Hoerer-Gruesse in den Discord schicken
 * (`site.discordGreetingsChannelId`), ueber den Bot (DISCORD_BOT_TOKEN).
 *
 * Nur freigegebene, nie wartende: Im Discord steht dasselbe wie auf /gruesse.
 * Verschwindet ein Gruss dort (geloescht oder nachtraeglich abgelehnt), geht
 * auch die Nachricht im Discord weg. Gepostet wird nur von der
 * Production-Seite, aus demselben Grund wie in news.ts.
 */
const DISCORD_API = "https://discord.com/api/v10";
const ACCENT_COLOR = 0xffd60a;
const MAX_ATTEMPTS = 3;
const SWEEP_INTERVAL_MS = 60_000;
const BATCH = 5;
/** Discord: Nachricht besteht aus Components v2 statt content/embeds. */
const IS_COMPONENTS_V2 = 1 << 15;

let lastSweep = 0;

function enabled(): boolean {
  return (
    isProductionDeploy() &&
    Boolean(process.env.DISCORD_BOT_TOKEN) &&
    /^\d{5,25}$/.test(site.discordGreetingsChannelId)
  );
}

function discord(path: string, method: "POST" | "DELETE", body?: unknown): Promise<Response> {
  return fetch(`${DISCORD_API}/channels/${site.discordGreetingsChannelId}/messages${path}`, {
    method,
    headers: {
      Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
}

/** Schickt, was freigegeben und noch nicht im Discord ist, aelteste zuerst. */
export async function postDueGreetings({ force = false } = {}): Promise<void> {
  if (!enabled()) return;
  const now = Date.now();
  if (!force && now - lastSweep < SWEEP_INTERVAL_MS) return;
  lastSweep = now;

  try {
    const due = await greetings()
      .find({
        status: "approved",
        discordPostedAt: null,
        discordAttempts: { $not: { $gte: MAX_ATTEMPTS } },
      })
      .sort({ createdAt: 1 })
      .limit(BATCH)
      .toArray();

    for (const greeting of due) {
      if (!(await post(greeting))) break;
    }
  } catch (error) {
    console.error("[discord-gruesse] Durchlauf fehlgeschlagen", error);
  }
}

/** `false` heisst: Gerade geht nichts, der Rest wartet auf den naechsten Durchlauf. */
async function post(greeting: Greeting & { _id: ObjectId }): Promise<boolean> {
  // Erst fuer sich beanspruchen, dann senden — sonst posten zwei Anfragen doppelt.
  const claim = await greetings().updateOne(
    { _id: greeting._id, status: "approved", discordPostedAt: null },
    { $set: { discordPostedAt: new Date() } },
  );
  if (claim.modifiedCount === 0) return true;

  try {
    const res = await discord("", "POST", buildGreetingMessage(greeting));
    if (!res.ok) {
      console.error(`[discord-gruesse] Discord antwortet ${res.status}: ${await res.text()}`);
      // Nur ein abgelehnter Inhalt zaehlt als Versuch. Fehlende Rechte, Limits
      // und Stoerungen liegen nicht am Gruss, der soll danach noch rausgehen.
      await release(greeting._id, res.status === 400);
      return res.status === 400;
    }
    const message = (await res.json()) as { id: string };
    const saved = await greetings().updateOne(
      { _id: greeting._id, status: "approved" },
      { $set: { discordMessageId: message.id } },
    );
    // Waehrend des Sendens geloescht oder abgelehnt: gleich wieder weg damit.
    if (saved.matchedCount === 0) await removeGreetingMessage(message.id);
    return true;
  } catch (error) {
    console.error("[discord-gruesse] nicht gesendet", error);
    await release(greeting._id, false);
    return false;
  }
}

async function release(id: ObjectId, countAttempt: boolean): Promise<void> {
  await greetings().updateOne(
    { _id: id },
    { $unset: { discordPostedAt: "" }, ...(countAttempt ? { $inc: { discordAttempts: 1 } } : {}) },
  );
}

/** Nimmt die Nachricht zu einem Gruss wieder aus dem Discord. */
export async function removeGreetingMessage(messageId: string | undefined): Promise<void> {
  if (!messageId || !enabled()) return;
  try {
    const res = await discord(`/${messageId}`, "DELETE");
    if (!res.ok && res.status !== 404) throw new Error(`Discord antwortet ${res.status}: ${await res.text()}`);
  } catch (error) {
    console.error(`[discord-gruesse] Nachricht ${messageId} nicht geloescht`, error);
  }
}

/** Text von Hoerern: Formatierung und Erwaehnungen sollen nicht greifen. */
function plain(text: string): string {
  return text.replace(/([\\*_`~|>#[\]()<@:-])/g, "\\$1");
}

export function buildGreetingMessage(greeting: Pick<Greeting, "text" | "name" | "createdAt">) {
  const when = Math.floor(greeting.createdAt.getTime() / 1000);
  return {
    flags: IS_COMPONENTS_V2,
    allowed_mentions: { parse: [] },
    components: [
      {
        type: 17,
        accent_color: ACCENT_COLOR,
        components: [
          { type: 10, content: `### ${plain(greeting.text)}\n-# von **${plain(greeting.name)}** · <t:${when}:f>` },
          {
            type: 1,
            components: [
              { type: 2, style: 5, label: "Auch grüßen", url: new URL("/gruesse", site.canonicalUrl).toString() },
            ],
          },
        ],
      },
    ],
  };
}
