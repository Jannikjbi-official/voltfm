import { getRadioAidSchedule } from "@/lib/radioaid";
import { isChristmasSeason } from "@/lib/advent";

/**
 * Static station identity + navigation. Everything that is not editable in the
 * CMS and not secret lives here so pages never hardcode strings.
 */

/**
 * Die Kontaktadresse. Laeuft ueber den eigenen Mailserver (Stalwart auf dem
 * VoltFM-Server); dorthin schickt auch das Kontaktformular.
 */
const operatorEmail = "kontakt@voltfm.xyz";

export const site = {
  name: "VoltFM",
  tagline: "Dein Sound. Deine Community. Dein Radio.",
  description:
    "VoltFM ist ein kleines Webradio aus Hamburg. Seit 2022 rund um die Uhr Charts, Pop und Deutschrap über laut.fm, dazu News, Events und ein Discord.",
  /**
   * Was tatsaechlich laeuft. Steht bewusst hier und nicht aus der laut.fm-API:
   * Deren Genreliste ist fest vorgegeben, und was dort hinterlegt ist, hat mit
   * dem Programm schon einmal nicht uebereingestimmt (Schlager, Rock, Pop).
   */
  genres: ["Charts", "Pop", "Deutschrap"],
  /** Seit wann es die Station gibt — damals noch unter dem Namen jannikjbi. */
  foundedYear: 2022,
  /** Erster Monat der laut.fm-Station jannikjbi (laut.fm-Statistik beginnt im März 2022). */
  foundedMonth: 3,
  locale: "de_DE",
  lang: "de",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /**
   * The public domain, independent of the environment.
   *
   * `url` above points at whatever host the app currently runs on — localhost
   * in development, a preview host on Vercel. The Impressum has to name the
   * actual online offering, so it uses this instead.
   */
  canonicalUrl: "https://voltfm.xyz",
  discordUrl: process.env.NEXT_PUBLIC_DISCORD_URL ?? "https://discord.com/invite/2wCxEHJ6VZ",
  /** Hier kuendigt der Bot neue Beitraege an (src/services/discord/news.ts). */
  discordNewsChannelId: process.env.DISCORD_NEWS_CHANNEL_ID ?? "1570831941182161056",
  /** Hierhin schickt der Bot freigegebene Gruesse (src/services/discord/greetings.ts). */
  discordGreetingsChannelId: process.env.DISCORD_GREETINGS_CHANNEL_ID ?? "1585105009144504430",
  /** Ideen, Feedback und Bugs sammelt das Portal, nicht diese Seite. */
  ideasUrl: "https://portal.voltfm.xyz/ideen",
  /** Nur verlinkt, nichts eingebettet — es laedt also nichts von Meta. */
  instagramUrl: "https://www.instagram.com/voltfm_radio/",
  streamUrl:
    process.env.NEXT_PUBLIC_RADIO_STREAM_URL ?? "https://stream.laut.fm/jannikjbi",
  /**
   * Die erreichbare Kontaktadresse. § 5 DDG verlangt die Angabe einer
   * E-Mail-Adresse, und sie muss tatsaechlich funktionieren.
   */
  contactEmail: operatorEmail,
  /** Die Adresse der Station auf der eigenen Domain. */
  stationEmail: "kontakt@voltfm.xyz",
  legacyEmail: "admin@jannikjbi.de",
  /**
   * Solange das true ist, darf keine Stelle im UI eine @voltfm.xyz- oder
   * @jannikjbi.de-Adresse als funktionierenden Weg anbieten. Erreichbar sind
   * `contactEmail` und der Discord.
   */
  mailOutage: false,
  /**
   * Ist das Kontaktformular aktiv?
   *
   * Ja: Einsendungen landen in der Datenbank und gehen per Mail an
   * `stationEmail` (src/lib/mail.ts, SMTP-Zugang aus der .env). Die Server
   * Action lehnt Einsendungen ab, solange das hier false ist — ein
   * ausgeblendetes Formular haelt einen direkten POST nicht auf.
   */
  contactFormEnabled: true,
  /** Wo im Discord das Ticket aufgemacht wird. */
  supportChannelHint: "Kanal #ticket-erstellen",
  /**
   * Das VoltFM-Portal: Bewerbungen und Songwuensche laufen dort, nicht ueber
   * diese Seite. Seit 27.11.2026 portal.voltfm.xyz (davor
   * bewerbung.voltfm.xyz, ganz am Anfang dash.pwr.lol).
   */
  portalUrl: "https://portal.voltfm.xyz/",
  applyUrl: "https://portal.voltfm.xyz/",
  /** Songwuensche: das Formular im Portal, nicht dessen Startseite. */
  songRequestUrl: "https://portal.voltfm.xyz/ideen?art=song",
  /** laut.fm station slug — drives every metadata endpoint. */
  station: stationSlug(process.env.NEXT_PUBLIC_RADIO_STATION),
} as const;

const station = stationSlug(process.env.NEXT_PUBLIC_RADIO_STATION);

/**
 * How VoltFM is allowed to play its own stream.
 *
 * laut.fm's Nutzungsbedingungen § 6 Abs. 9 forbid embedding their audio streams
 * on third-party sites and explicitly allow linking, provided the click leads
 * away to laut.fm or opens it in a separate window. So on-site playback stays
 * OFF and the play button is a link-out.
 *
 * The embedded player is not deleted, it is switched off: as soon as VoltFM
 * streams from a provider whose licence covers on-site playback, set
 * NEXT_PUBLIC_RADIO_EMBED=true and NEXT_PUBLIC_RADIO_STREAM_URL, and the full
 * player (including the consent gate) comes back.
 */
/**
 * Funktionen, die bewusst abgeschaltet sind.
 *
 * Der Sendeplan liegt still, bis VoltFM einen eigenen Sendeserver hat. Erst
 * dann lassen sich Sendeplaetze verlaesslich zusagen und Dinge wie Songwuensche
 * anbieten — solange das Programm bei laut.fm als eine durchlaufende Playlist
 * liegt, waere ein Sendeplan ein Versprechen, das der Sender nicht halten kann.
 *
 * Zum Wiedereinschalten: hier auf true setzen. Die Seite, der Menuepunkt und
 * die Verweise darauf kommen dann von selbst zurueck.
 */
export const features = {
  schedule: false,
} as const;

export const radio = {
  embedAllowed: process.env.NEXT_PUBLIC_RADIO_EMBED === "true",
  /**
   * Wohin "hören" fuehrt, solange nicht eingebettet wird: die Stationsseite von
   * lautstation.de, in einem neuen Fenster. Entscheidung des Betreibers vom
   * 25.10.2026 — vorher war es laut.fm selbst. Eingebettet wird weiterhin
   * nichts; der Player laeuft auf lautstation.de, nicht auf voltfm.xyz.
   */
  externalUrl: `https://lautstation.de/?station=${station}`,
  /** Wer die Seite hinter `externalUrl` betreibt — fuer Hinweis und Datenschutz. */
  externalName: "lautstation.de",
  externalPrivacyUrl: "https://lautstation.de/?mode=datenschutz",
  /** Von dort kommt der Stream selbst. */
  providerName: "laut.fm",
  providerTermsUrl: "https://laut.fm/pages/terms_and_conditions",
  providerPrivacyUrl: "https://laut.fm/pages/privacy",
} as const;

/**
 * Anbieterkennzeichnung. § 5 DDG requires a name and a deliverable postal
 * address, and § 18 Abs. 2 MStV a person responsible for editorial content —
 * so this is legally required data, not decoration.
 */
/**
 * Öffentlicher Discord-Bot „VoltFM Radio“ (Repo Jannikjbi-official/voltfm-bot).
 * Die Client-ID steht im Discord Developer Portal unter General Information.
 * Rechte: Kanal ansehen, Nachrichten senden, Links einbetten, Verbinden, Sprechen,
 * Sprachkanal-Status setzen.
 */
const RADIO_BOT_CLIENT_ID = "1542561351132778516";
export const radioBot = {
  clientId: RADIO_BOT_CLIENT_ID,
  inviteUrl: `https://discord.com/oauth2/authorize?client_id=${RADIO_BOT_CLIENT_ID}&scope=bot%20applications.commands&permissions=281474979859456`,
  termsPath: "/bot/nutzungsbedingungen",
  privacyPath: "/bot/datenschutz",
} as const;

export const operator = {
  name: "Jannik Bolting",
  street: "Burenkamp 16",
  postalCode: "26127",
  city: "Oldenburg (Oldb)",
  country: "Deutschland",
  email: operatorEmail,
} as const;

export type NavItem = {
  href: string;
  label: string;
  /** Short description used in the mobile drawer and the mega menu. */
  hint?: string;
  /**
   * Nur zeitweise sichtbar. Wer das setzt, wird von `buildMainNav()` gefiltert
   * — der Eintrag darf also nie ungefiltert gerendert werden.
   */
  seasonal?: boolean;
  /** Haengt an einem Schalter aus `features`. */
  feature?: keyof typeof features;
  /** Fuehrt aus der Seite heraus (Discord) — oeffnet einen neuen Tab. */
  external?: boolean;
};

/**
 * Die Kopfzeile: die sechs Bereiche, die am meisten gebraucht werden.
 *
 * Alles Weitere steht unter "Mehr" (`moreNav`) als Klappmenue mit Symbol und
 * kurzer Beschreibung. RadioAid steht bewusst nicht hier: Der Banner auf der
 * Startseite und der Footer reichen fuer eine Aktion, die einmal im Jahr laeuft.
 */
export const mainNav: NavItem[] = [
  { href: "/radio", label: "Hören", hint: "Livestream und was gerade läuft" },
  { href: "/programm", label: "Programm", hint: "Wann was läuft" },
  { href: "/news", label: "News", hint: "Neuigkeiten von VoltFM" },
  { href: "/events", label: "Events", hint: "Specials und Community-Termine" },
  { href: "/moderatoren", label: "Team", hint: "Wer hinter VoltFM steckt" },
  { href: site.portalUrl, label: "Mitmachen", hint: "Bewerben im VoltFM-Portal", external: true },
];

/** Das Klappmenue "Mehr" in der Kopfzeile, am Handy als eigene Gruppe. */
export const moreNav: NavItem[] = [
  /* Nur vom 1. Dezember bis 6. Januar — siehe buildMoreNav(). */
  { href: "/advent", label: "Adventskalender", hint: "Jeden Tag eine Tür bis Heiligabend", seasonal: true },
  { href: "/charts", label: "Charts", hint: "Was bei uns am häufigsten läuft" },
  { href: "/gespielt", label: "Was lief wann", hint: "Jeder Song mit Tag und Uhrzeit" },
  { href: "/partner", label: "Partner", hint: "Projekte, mit denen wir arbeiten" },
  { href: "/spotlight", label: "Im Fokus", hint: "Leute aus Team und Community" },
  { href: "/bot", label: "Discord-Bot", hint: "VoltFM in deinem Sprachkanal" },
  { href: "/overlay", label: "Stream-Overlay", hint: "VoltFM-Karte für OBS" },
  { href: "/gruesse", label: "Grüße", hint: "Grüß alle, die gerade mithören" },
  { href: site.discordUrl, label: "Discord", hint: "Ankündigungen und Support", external: true },
];

/** Infoseiten: klein unten im Handy-Menue, dazu im Footer. */
export const secondaryNav: NavItem[] = [
  { href: "/ueber-uns", label: "Über uns", hint: "Geschichte, Team und Mission" },
  { href: "/community", label: "Community", hint: "Discord, Social Media und Mitmachen" },
  { href: "/faq", label: "FAQ", hint: "Antworten auf häufige Fragen" },
  { href: "/presse", label: "Presse", hint: "Kurzprofil, Zahlen und Logo" },
  { href: "/kontakt", label: "Kontakt", hint: "Discord-Ticket oder E-Mail" },
  { href: "/partner-werden", label: "Partner werden", hint: "Wie eine Partnerschaft läuft" },
  { href: "/neu", label: "Was ist neu", hint: "Was sich an der Seite geändert hat" },
];

/**
 * Jede Seite, die man ueber die Suche oder die 404-Seite finden soll — also
 * die Leisten oben zusammen, ohne den Weg nach draussen.
 */
export const sitePages: NavItem[] = [
  ...mainNav.filter((item) => !item.external),
  /* Nur rund um die Sendung — siehe buildPageIndex(). */
  { href: "/radioaid", label: "RadioAid", hint: "24 Stunden Charity-Radio", seasonal: true },
  ...moreNav.filter((item) => !item.external),
  { href: "/wunsch", label: "Song wünschen", hint: "Wünsche laufen über das VoltFM-Portal" },
  { href: "/mitmachen", label: "So machst du mit", hint: "Moderieren, schreiben oder einfach dabei sein" },
  { href: "/so-gehts", label: "So geht's", hint: "Hören, wünschen, mitmachen" },
  ...secondaryNav,
];

/**
 * Der Footer in vier Spalten nach Thema. Jede Seite steht genau einmal darin.
 */
export const footerNav: { title: string; items: NavItem[] }[] = [
  {
    title: "Radio",
    items: [
      { href: "/radio", label: "Livestream" },
      { href: "/programm", label: "Programm" },
      { href: "/charts", label: "Charts" },
      { href: "/gespielt", label: "Was lief wann" },
      { href: "/wunsch", label: "Song wünschen" },
    ],
  },
  {
    title: "Entdecken",
    items: [
      { href: "/news", label: "News" },
      { href: "/events", label: "Events" },
      { href: "/spotlight", label: "Im Fokus" },
      { href: "/moderatoren", label: "Team" },
      { href: "/partner", label: "Partner" },
      ...(process.env.DISCORD_HIGHLIGHTS_CHANNEL_ID ? [{ href: "/highlights", label: "Highlights" }] : []),
      { href: "/radioaid", label: "RadioAid" },
    ],
  },
  {
    title: "Mitmachen",
    items: [
      { href: site.portalUrl, label: "Bewerben", external: true },
      { href: "/gruesse", label: "Grüße schicken" },
      { href: "/community", label: "Community" },
      { href: "/partner-werden", label: "Partner werden" },
      { href: "/overlay", label: "Stream-Overlay" },
      { href: "/bot", label: "Discord-Bot" },
    ],
  },
  {
    title: "VoltFM",
    items: [
      { href: "/ueber-uns", label: "Über uns" },
      { href: "/so-gehts", label: "So geht's" },
      { href: "/faq", label: "FAQ" },
      { href: "/presse", label: "Presse" },
      { href: "/kontakt", label: "Kontakt" },
      { href: "/neu", label: "Was ist neu" },
    ],
  },
];

/**
 * Die Hauptnavigation fuer den aktuellen Zeitpunkt.
 *
 * Zeitabhaengige Eintraege (`seasonal`) werden hier herausgefiltert. Der
 * Aufruf gehoert in eine Server-Komponente: Wuerde der Browser filtern, haetten
 * Server- und Client-Markup unterschiedliche Eintraege und das Hydrieren
 * schluege fehl.
 */
export function buildMainNav(now: Date = new Date()): NavItem[] {
  return mainNav.filter((item) => isAvailable(item, now));
}

/** "Mehr" ohne Eintraege ausserhalb ihrer Zeit (Adventskalender). */
export function buildMoreNav(now: Date = new Date()): NavItem[] {
  return moreNav.filter((item) => isAvailable(item, now));
}

/** Alle Seiten fuer Suche und 404, ohne abgeschaltete und ausserhalb ihrer Zeit. */
export function buildPageIndex(now: Date = new Date()): NavItem[] {
  return sitePages.filter((item) => isAvailable(item, now));
}

function isAvailable(item: NavItem, now: Date): boolean {
  if (item.feature && !features[item.feature]) return false;
  if (!item.seasonal) return true;
  if (item.href === "/radioaid") return getRadioAidSchedule(now).showInNav;
  if (item.href === "/advent") return isChristmasSeason(now);
  return true;
}

/**
 * Der laut.fm-Sendername aus NEXT_PUBLIC_RADIO_STATION. Erwartet wird nur der
 * Name ("jannikjbi"). Steht dort ein ganzer Link wie https://laut.fm/jannikjbi,
 * zaehlt der letzte Pfadteil — sonst fragen Metadaten, Playlist und Player
 * eine Station ab, die es nicht gibt (so geschehen nach dem Umzug, Nov 2026).
 * Als Funktionsdeklaration, damit `site` sie schon beim Laden nutzen kann.
 */
function stationSlug(raw: string | undefined): string {
  const fallback = "jannikjbi";
  const value = (raw ?? "").trim().replace(/^['"]|['"]$/g, "");
  if (!value) return fallback;
  const slug = value.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() ?? "";
  return /^[a-z0-9_-]{2,40}$/i.test(slug) ? slug.toLowerCase() : fallback;
}
