import "server-only";

import { articles, categories } from "@/db/collections";
import { site } from "@/lib/site";
import type { Article } from "@/types/content";
import { isProductionDeploy } from "@/lib/deploy";

/**
 * Neue Beitraege im Discord ankuendigen.
 *
 * Eine Nachricht mit Titel, Teaser, Autor und Titelbild geht in den
 * News-Kanal. Zwei Wege, der erste gewinnt:
 *   1. DISCORD_NEWS_WEBHOOK_URL — ein Webhook des Kanals. Wie ein Passwort:
 *      Wer die Adresse kennt, kann in den Kanal schreiben. Nur als geheime
 *      Umgebungsvariable, nie im Code und nie im Log.
 *   2. Der Bot (DISCORD_BOT_TOKEN, derselbe wie fuer die Profilbilder) mit
 *      DISCORD_NEWS_CHANNEL_ID.
 *
 * Gepostet wird nur von der Production-Seite: Vorschau und dev.voltfm.xyz
 * teilen sich die Datenbank und den Token, und eine Vorschau soll nicht in den
 * echten Kanal schreiben. Ein Beitrag, der auf dev veroeffentlicht wird, wird
 * deshalb angekuendigt, sobald die Production-Seite das naechste Mal laeuft.
 *
 * Jeder Beitrag geht genau einmal raus: Wer ihn ankuendigt, setzt vorher
 * `discordAnnouncedAt` — und nur, wenn das Feld noch leer war. Zwei Anfragen
 * gleichzeitig koennen sich so nicht doppelt melden. Schlaegt das Senden fehl,
 * wird das Feld wieder geleert und es spaeter erneut versucht, hoechstens
 * dreimal.
 */

const DISCORD_API = "https://discord.com/api/v10";
/** Logo-Gelb (#FFD60A) als Seitenstreifen der Karte. */
const EMBED_COLOR = 0xffd60a;
const MAX_ATTEMPTS = 3;
/** Nicht bei jedem Seitenaufruf in die Datenbank schauen. */
const SWEEP_INTERVAL_MS = 60_000;
/** Pro Durchlauf hoechstens so viele — falls sich doch einmal etwas staut. */
const BATCH = 3;

let lastSweep = 0;

/** Der Webhook, wenn einer gesetzt und gueltig ist. */
function webhookUrl(): string | null {
  const raw = process.env.DISCORD_NEWS_WEBHOOK_URL?.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const okHost = ["discord.com", "discordapp.com", "ptb.discord.com", "canary.discord.com"].includes(url.hostname);
    const okPath = /^\/api(\/v\d+)?\/webhooks\/\d{5,25}\/[\w-]+\/?$/.test(url.pathname);
    return url.protocol === "https:" && okHost && okPath ? `${url.origin}${url.pathname}` : null;
  } catch {
    return null;
  }
}

/** Ueber welchen Weg angekuendigt wird — fuer die Einstellungsseite. */
export function discordNewsTarget(): "webhook" | "bot" | null {
  if (webhookUrl()) return "webhook";
  if (process.env.DISCORD_BOT_TOKEN && /^\d{5,25}$/.test(site.discordNewsChannelId)) return "bot";
  return null;
}

export function discordNewsEnabled(): boolean {
  return isProductionDeploy() && discordNewsTarget() !== null;
}

/**
 * Kuendigt an, was live ist und noch nicht angekuendigt wurde.
 *
 * Laeuft nach der Antwort (`after()` im Root-Layout und nach dem Speichern im
 * Admin), haelt also keine Seite auf. Fehler landen im Log, nie beim Besucher.
 */
export async function announceDueArticles({ force = false } = {}): Promise<void> {
  if (!discordNewsEnabled()) return;
  const now = Date.now();
  if (!force && now - lastSweep < SWEEP_INTERVAL_MS) return;
  lastSweep = now;

  try {
    const due = await articles()
      .find({
        status: "published",
        publishedAt: { $lte: new Date() },
        discordAnnouncedAt: null,
        announceOnDiscord: { $ne: false },
        discordAnnounceAttempts: { $not: { $gte: MAX_ATTEMPTS } },
      })
      .sort({ publishedAt: 1 })
      .limit(BATCH)
      .toArray();

    for (const article of due) await announce(article);
  } catch (error) {
    console.error("[discord-news] Durchlauf fehlgeschlagen", error);
  }
}

async function announce(article: Article): Promise<void> {
  // Erst den Beitrag fuer sich beanspruchen, dann senden.
  const claim = await articles().updateOne(
    { _id: article._id, discordAnnouncedAt: null },
    { $set: { discordAnnouncedAt: new Date() } },
  );
  if (claim.modifiedCount === 0) return;

  try {
    const category = await categories().findOne({ slug: article.categorySlug });
    const body = JSON.stringify(buildMessage(article, category?.name));
    const webhook = webhookUrl();
    // ?wait=true: Discord antwortet mit der Nachricht, so bekommen wir die ID.
    const res = webhook
      ? await fetch(`${webhook}?wait=true&with_components=true`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        })
      : await fetch(`${DISCORD_API}/channels/${site.discordNewsChannelId}/messages`, {
          method: "POST",
          headers: {
            Authorization: `Bot ${process.env.DISCORD_BOT_TOKEN}`,
            "Content-Type": "application/json",
          },
          body,
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
    // Die Antwort von Discord enthaelt nie die Webhook-Adresse — sie darf ins Log.
    if (!res.ok) throw new Error(`Discord antwortet ${res.status}: ${await res.text()}`);

    const message = (await res.json()) as { id: string };
    await articles().updateOne({ _id: article._id }, { $set: { discordMessageId: message.id } });
  } catch (error) {
    console.error(`[discord-news] /news/${article.slug} nicht angekuendigt`, error);
    await articles().updateOne(
      { _id: article._id },
      { $unset: { discordAnnouncedAt: "" }, $inc: { discordAnnounceAttempts: 1 } },
    );
  }
}

/** Absolute Adresse: Discord holt Link und Bild selbst ab. */
function absolute(path: string): string {
  return new URL(path, site.canonicalUrl).toString();
}

/** Eigenes Server-Emoji (VoltFM-Discord), wie in den Ankuendigungen. */
const NEWS_EMOJI = { id: "1575198131753066667", name: "news" };
/** Discord: Nachricht besteht aus Components v2 statt content/embeds. */
const IS_COMPONENTS_V2 = 1 << 15;
/** Jede Ankuendigung hat genau ein Banner: das Titelbild, sonst dieses (src/app/opengraph-image.png). */
const FALLBACK_BANNER = { path: "/opengraph-image.png", alt: "VoltFM: Dein Sound. Deine Community. Dein Radio." };

/**
 * Die Nachricht: eine Karte im Stil der Ankuendigungen (Components v2) mit
 * "Neuer Artikel", Titel, Teaser, genau einem Banner (Titelbild oder das
 * VoltFM-Banner) und einem Button zum Beitrag.
 * Kein eigener Text ausser diesem Rahmen. Niemand wird erwaehnt oder angepingt.
 */
export function buildMessage(
  article: Pick<
    Article,
    "title" | "slug" | "excerpt" | "authorName" | "coverImage" | "coverAlt" | "publishedAt"
  >,
  categoryName?: string,
) {
  const url = absolute(`/news/${article.slug}`);
  const emoji = `<:${NEWS_EMOJI.name}:${NEWS_EMOJI.id}>`;
  const kicker = categoryName ? `Neuer Artikel · ${categoryName}` : "Neuer Artikel";
  const when = article.publishedAt
    ? ` · <t:${Math.floor(new Date(article.publishedAt).getTime() / 1000)}:D>`
    : "";
  const title = article.title.replace(/[\[\]]/g, "").slice(0, 200);

  return {
    flags: IS_COMPONENTS_V2,
    allowed_mentions: { parse: [] },
    components: [
      {
        type: 17,
        accent_color: EMBED_COLOR,
        components: [
          { type: 10, content: `-# ${emoji} ${kicker}` },
          { type: 10, content: `## [${title}](${url})
${article.excerpt.slice(0, 1200)}` },
          {
            type: 12,
            items: [
              article.coverImage
                ? {
                    media: { url: absolute(article.coverImage) },
                    ...(article.coverAlt ? { description: article.coverAlt.slice(0, 1000) } : {}),
                  }
                : { media: { url: absolute(FALLBACK_BANNER.path) }, description: FALLBACK_BANNER.alt },
            ],
          },
          { type: 14, divider: true, spacing: 1 },
          { type: 10, content: `-# von ${article.authorName.slice(0, 80)}${when} · voltfm.xyz` },
          {
            type: 1,
            components: [{ type: 2, style: 5, label: "Artikel lesen", emoji: NEWS_EMOJI, url }],
          },
        ],
      },
    ],
  };
}
