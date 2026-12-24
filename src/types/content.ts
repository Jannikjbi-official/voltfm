import type { ObjectId } from "mongodb";
import type { DirectoryId } from "@/lib/listings";

import type { ProfileLayout } from "@/lib/profile-layouts";

export type ArticleStatus = "draft" | "scheduled" | "published" | "archived";
export type EventStatus = "upcoming" | "live" | "past" | "cancelled";

/** Stored shape (Mongo, with ObjectId) vs. serialised shape (sent to the client). */
export type WithId<T> = T & { _id: ObjectId };
export type Serialized<T> = Omit<T, "_id"> & { id: string };

export interface Category {
  _id?: ObjectId;
  name: string;
  slug: string;
  description?: string;
  /** Hue offset from the VoltFM primary, so category colours stay on-brand. */
  hue?: number;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Article {
  _id?: ObjectId;
  title: string;
  slug: string;
  excerpt: string;
  /** Rich text stored as HTML produced by the admin editor. Sanitised on write. */
  content: string;
  /**
   * Was im Editor stand, bevor daraus HTML wurde.
   *
   * Gerendert wird immer `content`; dieses Feld existiert nur, damit beim
   * Bearbeiten wieder der getippte Markdown-Text erscheint und nicht das
   * erzeugte HTML. Bei Beitraegen aus der HTML-Zeit fehlt es — dann wird
   * `content` gezeigt, und der Konverter reicht HTML unveraendert durch.
   */
  contentSource?: string;
  coverImage?: string;
  coverAlt?: string;
  authorId?: string;
  authorName: string;
  categorySlug: string;
  tags: string[];
  status: ArticleStatus;
  featured: boolean;
  publishedAt: Date | null;
  updatedAt: Date;
  createdAt: Date;
  readingTime: number;
  /**
   * Im Discord ankuendigen, sobald der Beitrag live ist. Fehlt = ja. Was vor
   * November 2026 schon online war, steht auf false (Migration 021), damit es
   * nicht nachtraeglich gepostet wird. Siehe src/services/discord/news.ts.
   */
  announceOnDiscord?: boolean;
  /** Wann der Bot den Beitrag im Discord angekuendigt hat. */
  discordAnnouncedAt?: Date | null;
  /**
   * Grosse Zeile auf dem erzeugten Titelbild, z. B. "2.500" — fuer Beitraege
   * ohne Foto, die eine Zahl feiern (src/services/milestones).
   */
  coverLabel?: string;
  discordMessageId?: string;
  discordAnnounceAttempts?: number;
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
}

export interface Host {
  _id?: ObjectId;
  name: string;
  slug: string;
  role: string;
  /** Ein Satz unter dem Namen — kuerzer als die Rolle, persoenlicher. */
  tagline?: string;
  bio: string;
  /** Motto oder Lieblingssatz, auf der Profilseite hervorgehoben. */
  quote?: string;
  /** Musikrichtungen, fuer die diese Person steht. */
  genres: string[];
  /** Seit wann bei VoltFM. */
  joinedAt?: Date | null;
  /** Wo diese Person sitzt — der Sender ist verteilt. */
  location?: string;
  /**
   * Freie Zusatzangaben fuer die Faktenleiste, als Paare aus Bezeichnung und
   * Wert. Damit laesst sich alles nachtragen, wofuer es kein eigenes Feld gibt
   * — Lieblingsalbum, Equipment, Sendungsjubilaeum.
   */
  details: { label: string; value: string }[];
  image?: string;
  /** Discord snowflake, used to pull the avatar from Discord as a fallback. */
  discordUserId?: string | null;
  /**
   * Welcher Aufbau die Profilseite bekommt, damit nicht jedes Profil dieselbe
   * Vorlage ist. Aeltere Datensaetze tragen noch die Werte von vor Oktober
   * 2026; `normalizeHost` stellt sie beim Lesen um.
   */
  profileLayout?: ProfileLayout;
  /**
   * Eigene Farbe der Person, als OKLCH-Hue (0-360). Leer heisst: Die Seite
   * nimmt den Farbton des Profilbilds.
   */
  accentHue?: number | null;
  socials: { label: string; url: string }[];
  /** Slugs of shows this host presents. */
  showSlugs: string[];
  order: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Show {
  _id?: ObjectId;
  title: string;
  slug: string;
  description: string;
  image?: string;
  hostSlugs: string[];
  /** 0 = Sunday … 6 = Saturday, matching Date#getDay. */
  weekday: number;
  /** Local station time, "HH:MM". */
  startTime: string;
  endTime: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface VoltEvent {
  _id?: ObjectId;
  title: string;
  slug: string;
  description: string;
  content?: string;
  /** Siehe `Article.contentSource`. */
  contentSource?: string;
  startsAt: Date;
  endsAt: Date | null;
  location: string;
  image?: string;
  category: string;
  status: EventStatus;
  url?: string;
  /** Rückblick nach dem Termin: bereinigtes HTML aus dem Markdown-Editor. */
  rueckblick?: string;
  /** Der getippte Markdown-Text zum Rückblick. Siehe `Article.contentSource`. */
  rueckblickSource?: string;
  /** Bis zu sechs Bilder zum Rückblick, als `/api/bilder/<kennung>`, jedes mit Beschreibung. */
  rueckblickBilder?: { url: string; alt: string }[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Ein Partner von VoltFM, z. B. ein Twitch-Streamer, mit dem der Sender
 * zusammenarbeitet. Oeffentlich unter /partner und /partner/<slug>.
 */
export interface Partner {
  _id?: ObjectId;
  name: string;
  slug: string;
  /** Ein, zwei Saetze fuer die Liste, hoechstens 160 Zeichen. */
  kurz: string;
  /** Bereinigtes HTML aus dem Markdown-Editor. Siehe `Article.content`. */
  content?: string;
  /** Siehe `Article.contentSource`. */
  contentSource?: string;
  /** Quadratisches Logo bzw. Profilbild, als `/api/bilder/<kennung>`. */
  logo?: string;
  /** Breites Bild fuer den Kopf der Detailseite. */
  banner?: string;
  /** Twitch, YouTube, TikTok, Instagram, Discord, Website … */
  links: { label: string; url: string }[];
  active: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * „Im Fokus“: ein kurzes Porträt eines Teammitglieds oder einer Hörerin bzw.
 * eines Hörers. Öffentlich unter /spotlight und /spotlight/<slug>.
 */
export interface Spotlight {
  _id?: ObjectId;
  name: string;
  slug: string;
  art: "team" | "hoerer";
  /** Ein, zwei Sätze für die Liste, höchstens 200 Zeichen. */
  kurz: string;
  /** Bereinigtes HTML aus dem Markdown-Editor. Siehe `Article.content`. */
  content?: string;
  /** Siehe `Article.contentSource`. */
  contentSource?: string;
  /** Porträt oder passendes Bild, als `/api/bilder/<kennung>`. */
  bild?: string;
  /** Monat, in dem das Porträt im Fokus steht, als "JJJJ-MM". */
  monat: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Ein Eintrag der Zeitleiste auf /ueber-uns.
 *
 * `year` ist bewusst ein freier Text und keine Zahl: nicht jeder Schritt laesst
 * sich auf ein Jahr festnageln ("danach", "2023-2025").
 */
export interface TimelineEntry {
  _id?: ObjectId;
  /** Eindeutig, damit die Migration Eintraege wiedererkennt. */
  key: string;
  year: string;
  kicker: string;
  title: string;
  text: string;
  /** Optionaler Verweis, z. B. auf /radioaid. */
  href?: string;
  linkLabel?: string;
  /** Hebt den Eintrag als aktuellen Stand hervor. */
  current: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface MediaAsset {
  _id?: ObjectId;
  /**
   * Die Kennung, unter der das Bild ausgeliefert wird (`/api/bilder/<id>`).
   *
   * Fehlt bei Bildern, die noch vor dem eigenen Bild-Endpunkt hochgeladen
   * wurden — deren `url` zeigt direkt auf den Anbieter.
   */
  publicId?: string;
  /** Der Schlüssel beim Speicheranbieter. Verlässt den Server nicht. */
  storageKey?: string;
  url: string;
  alt: string;
  width?: number;
  height?: number;
  mimeType: string;
  uploadedBy?: string;
  createdAt: Date;
}

/**
 * Freigabe eines Vorschlags oder einer Playlist-Idee aus dem Discord. Der Text
 * selbst wird nicht gespeichert — nur, dass die Nachricht auf die Seite darf.
 */
export interface IdeaApproval {
  _id?: ObjectId;
  /** ID der Discord-Nachricht. */
  messageId: string;
  kind: "vorschlag" | "playlist" | "highlight";
  approvedAt: Date;
  /** Wer freigegeben hat (Name im Admin). */
  approvedBy: string;
}

export interface ContactMessage {
  _id?: ObjectId;
  name: string;
  email: string;
  subject: string;
  message: string;
  handled: boolean;
  createdAt: Date;
}

/**
 * Tageszahlen der Station aus der laut.fm-Radioadmin-API. Die API gibt nur
 * die letzten 15 Tage heraus; was laenger zurueckliegt, gibt es nur hier.
 */
export interface StationDay {
  _id?: ObjectId;
  /** Kalendertag, wie laut.fm ihn fuehrt: yyyy-mm-dd. */
  date: string;
  switchOns?: number;
  listeningHours?: number;
  /**
   * Die meisten Hoerer beim Start eines Songs an diesem Tag. null: geprueft,
   * aber keine Daten. Fehlt: noch nicht geprueft.
   */
  peak?: { listeners: number; at: Date | null; title: string; artist: string } | null;
  updatedAt: Date;
}

/** Hörstunden und Hörer eines Monats aus der laut.fm-Statistik, im Admin gepflegt. */
export interface ListeningMonthDoc {
  _id?: ObjectId;
  /** yyyy-mm, eindeutig */
  month: string;
  hours: number;
  listeners: number;
  /** Nur bei einem Monat, der noch läuft: Stand der Zahlen, yyyy-mm-dd. */
  until?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Eine erreichte Marke — jede gibt es genau einmal. */
export interface Milestone {
  _id?: ObjectId;
  /** z. B. "monat-2500", "gleichzeitig-25", "jahrestag-2027", "start". */
  key: string;
  reachedAt: Date;
  /** Der Beitrag dazu. Fehlt bei Marken, die beim Start schon erreicht waren. */
  articleSlug?: string;
  note?: string;
}

export interface SettingsDoc {
  _id?: ObjectId;
  key: "site";
  streamUrl: string;
  discordUrl: string;
  announcement?: { active: boolean; text: string; href?: string };
  /** Links zu VoltFM in Radio-Verzeichnissen (src/lib/listings.ts). "" = bewusst kein Link. */
  listings?: Partial<Record<DirectoryId, string>>;
  /** Player auf der Seite (src/services/settings/player.ts). Fehlt = an, false = Link zu lautstation.de. */
  playerEnabled?: boolean;
  updatedAt: Date;
}

/**
 * Ein gespielter Titel, so wie laut.fm ihn gemeldet hat. laut.fm liefert nur
 * die letzten zehn Songs; was laenger zurueckliegt, gibt es nur hier
 * (src/services/plays). Schluessel: startedAt + title + artist.
 */
export interface Play {
  _id?: ObjectId;
  title: string;
  artist: string;
  album?: string | null;
  startedAt: Date;
  endsAt?: Date | null;
  /** Nur, wenn die Metadaten schon ein Cover mitbringen. Wird nicht nachgesucht. */
  coverUrl?: string | null;
  /** Wann VoltFM den Eintrag angelegt hat. */
  recordedAt: Date;
}

/** Sichtbarkeit eines Zugangs: ab welcher Rolle er zu sehen ist. */
export type VaultLevel = "editor" | "admin" | "owner";

/**
 * Ein gespeicherter Zugang (Admin → Zugangsdaten). Passwort und Notiz liegen
 * nur verschluesselt in der Datenbank (AES-256-GCM, Schluessel in
 * VOLTFM_VAULT_KEY), siehe src/lib/vault.ts.
 */
export interface Credential {
  _id?: ObjectId;
  title: string;
  username?: string;
  url?: string;
  /** Verschluesselt: "v1:<iv>:<tag>:<daten>", jeweils base64url. */
  secret: string;
  notes?: string;
  level: VaultLevel;
  createdBy: string;
  createdAt: Date;
  updatedBy: string;
  updatedAt: Date;
  /** Wer das Passwort zuletzt angezeigt hat — Name, nicht Kennung. */
  lastViewedBy?: string;
  lastViewedAt?: Date;
}

/**
 * Vorlage fuer einen neuen Artikel (Admin → News → Vorlagen). Fuellt nur das
 * Formular vor — gespeichert wird danach ein ganz normaler Artikel.
 */
export interface ArticleTemplate {
  _id?: ObjectId;
  name: string;
  /** Wofuer die Vorlage gedacht ist, eine Zeile. */
  description?: string;
  title: string;
  excerpt: string;
  /** Markdown, so wie es im Editor stehen soll. */
  content: string;
  categorySlug?: string;
  tags: string[];
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export type GreetingStatus = "pending" | "approved" | "rejected";

/**
 * Ein Hoerer-Gruss (/gruesse). Kommt nur von angemeldeten Konten und ist erst
 * nach Freigabe im Admin oeffentlich zu sehen — dann auf /gruesse und als
 * Laufband auf der Startseite.
 */
export interface Greeting {
  _id?: ObjectId;
  text: string;
  /** Der Name, der oeffentlich dabeisteht — vom Absender gewaehlt. */
  name: string;
  userId: string;
  status: GreetingStatus;
  createdAt: Date;
  reviewedAt?: Date;
  reviewedBy?: string;
  /** Wann der Gruss in den Discord ging, und die Nachricht dazu (services/discord/greetings.ts). */
  discordPostedAt?: Date | null;
  discordMessageId?: string;
  discordAttempts?: number;
  /** Soll in dieser Sendung vorgelesen werden: Slug des Events (siehe services/content/featured-show.ts). */
  forShow?: string;
  /** Titel der Sendung beim Einschicken, fürs Admin. */
  forShowTitle?: string;
  /** Im Sendungspult als vorgelesen abgehakt. */
  readOnAirAt?: Date | null;
}

/**
 * Ein Inhalt im Topf des Adventskalenders (/advent), gepflegt unter
 * Admin → Adventskalender. Ohne `day` wandert er zwischen den Tueren.
 */
export interface AdventEntry {
  _id?: ObjectId;
  title: string;
  /** Reiner Text, wird nicht als HTML ausgegeben. */
  text: string;
  /** Eigene Seite (`/charts`) oder https-Adresse. */
  href?: string;
  linkLabel?: string;
  /** Fester Tag (1–24), sonst wandert der Inhalt. */
  day?: number;
  createdAt: Date;
  updatedAt: Date;
}
